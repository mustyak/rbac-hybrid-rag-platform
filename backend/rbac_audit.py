#!/usr/bin/env python3
"""EVREN-RAG RBAC & Index Integrity Audit Script."""
import json
import sys
from datetime import datetime, timezone
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STORE_PATH = ROOT / "data" / "index_store.json"
AUDIT_LOG_PATH = ROOT / "data" / "rbac_audit_log.json"

VALID_CLEARANCES = {"Genel", "Kurum İçi", "Kısıtlı"}
REQUIRED_CHUNK_FIELDS = {"chunk_id", "doc_id", "sayfa_no", "erisim_seviyesi", "ocr_guven_skoru", "kaynak_tipi", "text"}


def main():
    now = datetime.now(timezone.utc).isoformat()
    if not STORE_PATH.exists():
        report = {
            "timestamp": now,
            "status": "warning",
            "total_documents": 0,
            "total_chunks": 0,
            "clearance_distribution": {},
            "issues": ["index_store.json bulunamadı"],
        }
    else:
        store = json.loads(STORE_PATH.read_text(encoding="utf-8"))
        docs = store.get("documents", {})
        chunks = store.get("chunks", [])
        issues = []
        dist = {"Genel": 0, "Kurum İçi": 0, "Kısıtlı": 0}
        seen_ids = set()

        for doc_id, meta in docs.items():
            lvl = meta.get("erisim_seviyesi")
            if lvl not in VALID_CLEARANCES:
                issues.append(f"Geçersiz doküman erişim seviyesi: {doc_id} -> {lvl}")

        for idx, ch in enumerate(chunks):
            cid = ch.get("chunk_id")
            if cid in seen_ids:
                issues.append(f"Tekrarlayan chunk_id: {cid}")
            seen_ids.add(cid)

            missing = [f for f in REQUIRED_CHUNK_FIELDS if f not in ch or ch[f] in (None, "")]
            if missing:
                issues.append(f"Eksik metadata ({cid or idx}): {', '.join(missing)}")

            lvl = ch.get("erisim_seviyesi")
            if lvl in dist:
                dist[lvl] += 1
            else:
                issues.append(f"Geçersiz parça erişim seviyesi ({cid}): {lvl}")

            if ch.get("doc_id") not in docs:
                issues.append(f"Yetim parça (doküman kaydı yok): {cid}")

        report = {
            "timestamp": now,
            "status": "healthy" if not issues else "issues_detected",
            "total_documents": len(docs),
            "total_chunks": len(chunks),
            "clearance_distribution": dist,
            "issue_count": len(issues),
            "issues": issues,
        }

    AUDIT_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    history = []
    if AUDIT_LOG_PATH.exists():
        try:
            existing = json.loads(AUDIT_LOG_PATH.read_text(encoding="utf-8"))
            if isinstance(existing, list):
                history = existing[-19:]
        except Exception:
            history = []
    history.append(report)
    AUDIT_LOG_PATH.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")

    print(json.dumps(report, ensure_ascii=False))


if __name__ == "__main__":
    main()
