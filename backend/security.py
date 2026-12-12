#!/usr/bin/env python3
"""EVREN-RAG shared security helpers.

Clearance is never taken from the client. A caller presents a bearer token;
the token's SHA-256 hash is looked up in a server-side principals file
(config/principals.json, outside version control) which defines the maximum
clearance of that principal. The client may only *narrow* that clearance.

Scripts read their input as one JSON object on stdin, so that user-supplied
text never ends up on a shell command line.
"""
import base64
import binascii
import hashlib
import hmac
import json
import os
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRINCIPALS_PATH = Path(os.environ.get("EVREN_PRINCIPALS_PATH", ROOT / "config" / "principals.json"))
QUERY_AUDIT_PATH = ROOT / "data" / "query_audit_log.jsonl"

CLEARANCE_RANK = {"Genel": 0, "Kurum İçi": 1, "Kısıtlı": 2}
LEVEL_ALIASES = {
    "genel": "Genel",
    "public": "Genel",
    "kurum içi": "Kurum İçi",
    "kurum ici": "Kurum İçi",
    "internal": "Kurum İçi",
    "kısıtlı": "Kısıtlı",
    "kisitli": "Kısıtlı",
    "restricted": "Kısıtlı",
}

MAX_STDIN_BYTES = int(os.environ.get("EVREN_MAX_STDIN_MB", "40")) * 1024 * 1024


class SecurityError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def normalize_level(value):
    """Map Turkish or English level names to the canonical Turkish label."""
    if not isinstance(value, str):
        return None
    if value in CLEARANCE_RANK:
        return value
    return LEVEL_ALIASES.get(value.strip().lower())


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def strip_bearer(value) -> str:
    if not isinstance(value, str):
        return ""
    value = value.strip()
    if value.lower().startswith("bearer "):
        value = value[7:].strip()
    return value


def load_principals():
    if not PRINCIPALS_PATH.exists():
        return []
    try:
        data = json.loads(PRINCIPALS_PATH.read_text(encoding="utf-8"))
    except Exception:
        return []
    return [p for p in data.get("principals", []) if isinstance(p, dict)]


def save_principals(principals):
    atomic_write_json(PRINCIPALS_PATH, {"principals": principals})


def resolve_principal(token):
    """Return {'name', 'clearance'} for a valid token, else None."""
    token = strip_bearer(token)
    if token:
        digest = hash_token(token)
        for p in load_principals():
            stored = p.get("key_sha256", "")
            level = normalize_level(p.get("clearance"))
            if level and not p.get("disabled") and hmac.compare_digest(stored, digest):
                return {"name": p.get("name", "unknown"), "clearance": level}
        # A presented but unknown token is always rejected (no silent fallback).
        return None
    # No token: use the principal marked "default" (single-user local setup).
    for p in load_principals():
        level = normalize_level(p.get("clearance"))
        if p.get("default") and level and not p.get("disabled"):
            return {"name": p.get("name", "default"), "clearance": level}
    if os.environ.get("EVREN_ALLOW_ANONYMOUS") == "1":
        return {"name": "anonymous", "clearance": "Genel"}
    return None


def require_principal(token):
    principal = resolve_principal(token)
    if principal is None:
        raise SecurityError("unauthorized", "Geçerli bir API anahtarı (Bearer token) gerekli.")
    return principal


def effective_clearance(principal, requested=None) -> str:
    """The principal's clearance, optionally narrowed (never widened) by the client."""
    cap = principal["clearance"]
    req = normalize_level(requested)
    if req and CLEARANCE_RANK[req] <= CLEARANCE_RANK[cap]:
        return req
    return cap


def can_access(clearance: str, level) -> bool:
    level = normalize_level(level)
    return level is not None and CLEARANCE_RANK[level] <= CLEARANCE_RANK[clearance]


def read_stdin_json():
    raw = sys.stdin.buffer.read(MAX_STDIN_BYTES + 1)
    if len(raw) > MAX_STDIN_BYTES:
        raise SecurityError("payload_too_large", "İstek gövdesi izin verilen boyutu aşıyor.")
    if not raw.strip():
        raise SecurityError("empty_input", "stdin üzerinden JSON girdi bekleniyor.")
    try:
        data = json.loads(raw.decode("utf-8-sig"))
    except Exception:
        raise SecurityError("invalid_json", "stdin girdisi geçerli JSON değil.")
    if not isinstance(data, dict):
        raise SecurityError("invalid_json", "stdin girdisi bir JSON nesnesi olmalı.")
    return data


_B64_RE = re.compile(r"^[A-Za-z0-9+/]+={0,2}$")
MAX_PAYLOAD_B64_CHARS = 7000  # Windows cmd.exe line limit is 8191; payload carries metadata only


def read_request(payload_b64=None):
    """Read the JSON request from a base64 argument (n8n Execute Command) or stdin.

    Base64 uses only [A-Za-z0-9+/=], so it cannot break out of a shell command line.
    """
    if payload_b64 is None:
        return read_stdin_json()
    if len(payload_b64) > MAX_PAYLOAD_B64_CHARS or not _B64_RE.match(payload_b64):
        raise SecurityError("invalid_payload", "payload-b64 geçerli base64 değil veya çok uzun.")
    try:
        data = json.loads(base64.b64decode(payload_b64, validate=True).decode("utf-8"))
    except (binascii.Error, ValueError, UnicodeDecodeError):
        raise SecurityError("invalid_payload", "payload-b64 çözülemedi.")
    if not isinstance(data, dict):
        raise SecurityError("invalid_payload", "payload bir JSON nesnesi olmalı.")
    return data


def atomic_write_json(path: Path, obj):
    """Write JSON via temp file + os.replace so readers never see a partial file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(obj, fh, ensure_ascii=False, indent=2)
        os.replace(tmp, path)
    except Exception:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def audit_query(event: dict):
    """Append one line to the query audit log (who asked, with which clearance)."""
    record = {"timestamp": datetime.now(timezone.utc).isoformat(), **event}
    try:
        QUERY_AUDIT_PATH.parent.mkdir(parents=True, exist_ok=True)
        with QUERY_AUDIT_PATH.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(record, ensure_ascii=False) + "\n")
    except OSError:
        pass


HTTP_STATUS = {"unauthorized": 401, "forbidden": 403, "not_found": 404, "payload_too_large": 413}


def emit_error(err: SecurityError):
    """Print a structured error and exit 0, so n8n can route on the JSON instead of a crash."""
    print(json.dumps({
        "error": err.code,
        "message": err.message,
        "http_status": HTTP_STATUS.get(err.code, 400),
    }, ensure_ascii=False))
    sys.exit(0)
