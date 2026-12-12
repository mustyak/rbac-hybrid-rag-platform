#!/usr/bin/env python3
"""EVREN-RAG Ingestion & OCR Pipeline (MarkItDown + Tesseract OCR + Chunking).

Webhook use: pass one JSON object on stdin with --stdin:
  {"action": "list", "token": "..."}
  {"action": "ingest", "token": "...", "filename": "x.pdf", "content_base64": "...", "erisim_seviyesi": "Kurum İçi"}
  {"action": "repair", "token": "...", "doc_id": "x.pdf", "repaired_text": "..."}
Local operator use (shell access already implies full access): --file PATH --clearance LEVEL
"""
import argparse
import base64
import binascii
import json
import os
import re
import sys
import unicodedata
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
STORE_PATH = DATA_DIR / "index_store.json"

VALID_CLEARANCES = {"Genel", "Kurum İçi", "Kısıtlı"}

from security import (
    SecurityError,
    atomic_write_json,
    can_access,
    emit_error,
    normalize_level,
    read_request,
    require_principal,
)

ALLOWED_EXTENSIONS = {
    ".pdf", ".docx", ".xlsx", ".pptx", ".txt", ".md", ".html", ".htm",
    ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp",
}
MAX_UPLOAD_BYTES = int(os.environ.get("EVREN_MAX_UPLOAD_MB", "20")) * 1024 * 1024
MAX_REPAIRED_CHARS = 2_000_000
# n8n writes uploaded bytes here under a server-generated name (see action "ingest_staged")
STAGING_DIR = Path(os.environ.get("EVREN_STAGING_DIR", DATA_DIR / "staging"))
STAGED_NAME_RE = re.compile(r"^stg_[A-Za-z0-9_-]{8,80}\.bin$")


def load_store():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not STORE_PATH.exists():
        return {"documents": {}, "chunks": []}
    try:
        return json.loads(STORE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"documents": {}, "chunks": []}


def save_store(store):
    atomic_write_json(STORE_PATH, store)


def sanitize_filename(name) -> str:
    """Keep only the base name and a safe character set; reject hidden/empty names."""
    if not isinstance(name, str):
        raise SecurityError("invalid_filename", "Dosya adı gerekli.")
    base = unicodedata.normalize("NFC", Path(name.replace("\\", "/")).name).strip()
    base = re.sub(r"[^\w.\- ]", "_", base)
    base = re.sub(r"\s+", "_", base)[:150]
    if not base or base.startswith(".") or "." not in base:
        raise SecurityError("invalid_filename", "Geçersiz dosya adı.")
    if Path(base).suffix.lower() not in ALLOWED_EXTENSIONS:
        raise SecurityError("unsupported_type", f"Desteklenmeyen dosya türü: {Path(base).suffix}")
    return base


def decode_upload(content_b64) -> bytes:
    if not isinstance(content_b64, str) or not content_b64:
        raise SecurityError("missing_content", "content_base64 gerekli.")
    if len(content_b64) > (MAX_UPLOAD_BYTES * 4) // 3 + 8:
        raise SecurityError("payload_too_large", f"Dosya {MAX_UPLOAD_BYTES // (1024 * 1024)} MB sınırını aşıyor.")
    try:
        data = base64.b64decode(content_b64, validate=True)
    except (binascii.Error, ValueError):
        raise SecurityError("invalid_content", "content_base64 geçerli base64 değil.")
    if not data:
        raise SecurityError("invalid_content", "Dosya boş.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise SecurityError("payload_too_large", f"Dosya {MAX_UPLOAD_BYTES // (1024 * 1024)} MB sınırını aşıyor.")
    return data


def assert_can_modify(store, doc_id: str, clearance: str):
    """A principal may not overwrite or repair a document above its own clearance."""
    existing = store.get("documents", {}).get(doc_id)
    if existing and not can_access(clearance, existing.get("erisim_seviyesi")):
        raise SecurityError("forbidden", "Bu dokümanı değiştirme yetkiniz yok.")


def extract_text(file_path: Path):
    ext = file_path.suffix.lower()
    if ext in {".png", ".jpg", ".jpeg", ".tiff", ".tif", ".bmp"}:
        try:
            import pytesseract
            from PIL import Image

            img = Image.open(file_path)
            data = pytesseract.image_to_data(img, lang="tur+eng", output_type=pytesseract.Output.DICT)
            words = [w for w in data.get("text", []) if w and w.strip()]
            confs = [float(c) for c in data.get("conf", []) if str(c).lstrip("-").isdigit() and float(c) >= 0]
            mean_conf = round(sum(confs) / len(confs), 2) if confs else 0.0
            return " ".join(words), mean_conf, "tesseract_ocr", True
        except Exception as exc:
            return f"[OCR Hatası / Tesseract bulunamadı: {exc}]", 0.0, "tesseract_ocr_fallback", True

    if ext in {".txt", ".md"}:
        text = file_path.read_text(encoding="utf-8", errors="replace")
        return text, 100.0, "metin", False

    # PDF, DOCX, XLSX, PPTX, HTML via MarkItDown
    try:
        from markitdown import MarkItDown

        md = MarkItDown()
        result = md.convert(str(file_path))
        text = (result.text_content or "").strip()
        if ext == ".pdf" and len(text) < 40:
            return text or "[Taranmış PDF - OCR gerekli]", 65.0, "pdf_ocr_gerekli", True
        return text, 98.0, "markitdown", False
    except Exception as exc:
        if ext == ".pdf":
            try:
                from pypdf import PdfReader

                reader = PdfReader(str(file_path))
                pages = []
                for idx, page in enumerate(reader.pages, start=1):
                    pages.append(f"## Sayfa {idx}\n" + (page.extract_text() or ""))
                text = "\n\n".join(pages).strip()
                conf = 96.0 if len(text) >= 40 else 60.0
                return text, conf, "pypdf", conf < 85.0
            except Exception as pdf_exc:
                return f"[PDF okuma hatası: {pdf_exc}]", 0.0, "hata", True
        return f"[MarkItDown hatası: {exc}]", 0.0, "hata", True


def chunk_text(text: str, doc_id: str, erisim_seviyesi: str, ocr_guven_skoru: float, kaynak_tipi: str, max_chars: int = 650, overlap: int = 80):
    chunks = []
    # Detect explicit page headers like "## Sayfa 2" or "--- Sayfa 2 ---"
    page_splits = re.split(r"(?:^|\n)(?:##\s*Sayfa\s*(\d+)|---\s*Sayfa\s*(\d+)\s*---)", text, flags=re.IGNORECASE)
    segments = []
    if len(page_splits) > 1:
        current_page = 1
        i = 0
        while i < len(page_splits):
            if i == 0:
                if page_splits[0].strip():
                    segments.append((1, page_splits[0].strip()))
                i += 1
            else:
                p_num = page_splits[i] or page_splits[i + 1] or str(current_page)
                current_page = int(p_num)
                body = page_splits[i + 2] if i + 2 < len(page_splits) else ""
                if body.strip():
                    segments.append((current_page, body.strip()))
                i += 3
    else:
        segments.append((1, text.strip()))

    idx = 0
    for sayfa_no, seg_text in segments:
        start = 0
        while start < len(seg_text):
            end = min(len(seg_text), start + max_chars)
            piece = seg_text[start:end].strip()
            if piece:
                idx += 1
                chunks.append({
                    "chunk_id": f"{doc_id}::p{sayfa_no}::c{idx}",
                    "doc_id": doc_id,
                    "sayfa_no": sayfa_no,
                    "erisim_seviyesi": erisim_seviyesi,
                    "ocr_guven_skoru": ocr_guven_skoru,
                    "kaynak_tipi": kaynak_tipi,
                    "text": piece,
                })
            if end >= len(seg_text):
                break
            start = max(0, end - overlap)
    return chunks


def upsert_document(doc_id: str, text: str, erisim_seviyesi: str, ocr_guven_skoru: float, kaynak_tipi: str):
    store = load_store()
    if erisim_seviyesi not in VALID_CLEARANCES:
        erisim_seviyesi = "Kurum İçi"

    # Remove old chunks for this doc_id
    store["chunks"] = [c for c in store.get("chunks", []) if c.get("doc_id") != doc_id]
    new_chunks = chunk_text(text, doc_id, erisim_seviyesi, ocr_guven_skoru, kaynak_tipi)
    store["chunks"].extend(new_chunks)
    store.setdefault("documents", {})[doc_id] = {
        "doc_id": doc_id,
        "erisim_seviyesi": erisim_seviyesi,
        "ocr_guven_skoru": ocr_guven_skoru,
        "kaynak_tipi": kaynak_tipi,
        "chunk_count": len(new_chunks),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    save_store(store)
    return len(new_chunks)


def ingest_file(file_path: Path, clearance_label: str):
    text, conf, source_type, used_ocr = extract_text(file_path)
    doc_id = file_path.name
    chunks_added = upsert_document(doc_id, text, clearance_label, conf, source_type)
    needs_repair = bool(used_ocr or conf < 85.0)
    return {
        "status": "ok",
        "doc_id": doc_id,
        "erisim_seviyesi": clearance_label if clearance_label in VALID_CLEARANCES else "Kurum İçi",
        "ocr_guven_skoru": conf,
        "kaynak_tipi": source_type,
        "needs_post_ocr_repair": needs_repair,
        "chunks_added": chunks_added,
        "raw_text": text[:12000] if needs_repair else "",
    }


def handle_stdin_request(payload: dict):
    principal = require_principal(payload.get("token"))
    clearance = principal["clearance"]
    action = payload.get("action", "ingest")

    if action == "list":
        store = load_store()
        docs = [d for d in store.get("documents", {}).values() if can_access(clearance, d.get("erisim_seviyesi"))]
        visible = {d["doc_id"] for d in docs}
        chunks = sum(1 for c in store.get("chunks", []) if c.get("doc_id") in visible)
        return {"documents": docs, "total_chunks": chunks}

    if action == "repair":
        doc_id = payload.get("doc_id")
        repaired = payload.get("repaired_text")
        if not isinstance(doc_id, str) or not isinstance(repaired, str) or not repaired.strip():
            raise SecurityError("invalid_request", "doc_id ve repaired_text gerekli.")
        if len(repaired) > MAX_REPAIRED_CHARS:
            raise SecurityError("payload_too_large", "Onarılmış metin çok uzun.")
        store = load_store()
        doc_meta = store.get("documents", {}).get(doc_id)
        if not doc_meta:
            raise SecurityError("not_found", "Doküman bulunamadı.")
        assert_can_modify(store, doc_id, clearance)
        count = upsert_document(doc_id, repaired, doc_meta["erisim_seviyesi"], 95.0, "evren_post_ocr_onarılmış")
        return {"status": "repaired", "doc_id": doc_id, "chunks_added": count, "ocr_guven_skoru": 95.0}

    if action == "ingest_staged":
        staged = payload.get("staged_file")
        if not isinstance(staged, str) or not STAGED_NAME_RE.match(staged):
            raise SecurityError("invalid_request", "Geçersiz staged_file.")
        staged_path = STAGING_DIR / staged
        try:
            if not staged_path.is_file():
                raise SecurityError("not_found", "Yüklenen dosya bulunamadı.")
            if staged_path.stat().st_size > MAX_UPLOAD_BYTES:
                raise SecurityError("payload_too_large", f"Dosya {MAX_UPLOAD_BYTES // (1024 * 1024)} MB sınırını aşıyor.")
            data = staged_path.read_bytes()
        finally:
            try:
                staged_path.unlink()
            except OSError:
                pass
        payload = {**payload, "content_base64": base64.b64encode(data).decode("ascii"), "action": "ingest"}
        action = "ingest"

    if action == "ingest":
        level = normalize_level(payload.get("erisim_seviyesi")) or "Kurum İçi"
        safe_name = sanitize_filename(payload.get("filename"))
        data = decode_upload(payload.get("content_base64"))
        assert_can_modify(load_store(), safe_name, clearance)
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        target = (UPLOAD_DIR / safe_name).resolve()
        if target.parent != UPLOAD_DIR.resolve():
            raise SecurityError("invalid_filename", "Geçersiz dosya yolu.")
        target.write_bytes(data)
        result = ingest_file(target, level)
        result["uploaded_by"] = principal["name"]
        return result

    raise SecurityError("invalid_action", "action: list | ingest | ingest_staged | repair")


def main():
    parser = argparse.ArgumentParser(description="EVREN-RAG Ingest & OCR")
    parser.add_argument("--stdin", action="store_true", help="Read a JSON request from stdin (webhook mode)")
    parser.add_argument("--payload-b64", help="Base64-encoded JSON request (n8n Execute Command)")
    parser.add_argument("--file", help="Local operator mode: path to local file")
    parser.add_argument("--clearance", default="Kurum İçi", help="Local operator mode: Genel | Kurum İçi | Kısıtlı")
    parser.add_argument("--list", action="store_true", help="Local operator mode: list all indexed documents")
    args = parser.parse_args()

    if args.stdin or args.payload_b64:
        try:
            print(json.dumps(handle_stdin_request(read_request(args.payload_b64)), ensure_ascii=False))
        except SecurityError as err:
            emit_error(err)
        return

    if args.list:
        store = load_store()
        docs = list(store.get("documents", {}).values())
        print(json.dumps({"documents": docs, "total_chunks": len(store.get("chunks", []))}, ensure_ascii=False))
        return

    if not args.file:
        print(json.dumps({"error": "missing_file", "message": "--stdin veya --file gerekli"}, ensure_ascii=False))
        sys.exit(1)
    file_path = Path(args.file)
    if not file_path.exists():
        print(json.dumps({"error": "file_not_found", "message": f"Dosya bulunamadı: {file_path}"}, ensure_ascii=False))
        sys.exit(1)
    level = normalize_level(args.clearance) or "Kurum İçi"
    print(json.dumps(ingest_file(file_path, level), ensure_ascii=False))


if __name__ == "__main__":
    main()
