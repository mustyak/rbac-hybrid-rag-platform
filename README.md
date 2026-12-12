# RBAC-Enabled Enterprise Hybrid RAG & Document Intelligence Platform

> **Türkçe Özet:** Çok formatlı kurumsal dokümanları (PDF, DOCX, XLSX, tarama görselleri) MarkItDown ve Tesseract OCR ile parçalayıp indeksleyen; sunucu taraflı SHA-256 Bearer Token doğrulama ve retrieval öncesi rol tabanlı erişim kontrolü (RBAC) ile BM25 + TF-IDF Cosine + Reciprocal Rank Fusion (RRF) hibrit arama yapan uçtan uca doküman zekası platformu.

---

## Problem Statement

Enterprise technical teams manage heterogeneous specifications (PDF, DOCX, XLSX, scanned schematics) across multiple security clearance levels (`Genel` / Public, `Kurum İçi` / Internal, `Kısıtlı` / Restricted). Standard RAG prototypes suffer from three critical gaps:

1. **Client-Side Access Bypass:** Passing clearance filters solely from the UI allows privilege escalation.
2. **Lexical vs. Semantic Trade-offs:** Dense-only search misses exact engineering codes (e.g., `1250 kVA`, `2.0 Ohm`, `IPsec IKEv2`), while keyword-only search misses paraphrased intent.
3. **Opaque Pipelines:** Scanned engineering PDFs/images fail silent extraction without OCR confidence gating or audit logs.

This platform resolves all three with **server-side SHA-256 Bearer Token RBAC**, **pre-retrieval clearance filtering**, **BM25 + TF-IDF Cosine + RRF fusion**, **OCR confidence gating**, and **immutable query & integrity audit trails**.

---

## System Architecture

```text
+-------------------------------------------------------------------------+
|                    React 19 + TypeScript + Tailwind UI                  |
|  - Query Composer, Citation Cards, Source Inspector, Demo / Live Modes  |
|  - Document Library Upload & Periodic RBAC Audit Trigger                |
+------------------------------------+------------------------------------+
                                     | HTTPS / Webhook (Authorization: Bearer)
                                     v
+-------------------------------------------------------------------------+
|                      n8n Multi-Workflow Orchestrator                    |
|  [1] POST /webhook/ocr-ingest   -> Staging + MarkItDown/OCR + Repair   |
|  [2] POST /webhook/evren-rag    -> Hybrid Search + LLM Inference        |
|  [3] Schedule/POST /rbac-audit  -> Periodic Index Integrity Audit       |
+------------------------------------+------------------------------------+
                                     | Base64-encoded JSON (--payload-b64)
                                     v
+-------------------------------------------------------------------------+
|                   Python Security & Hybrid Retrieval Core               |
|  1. security.py       : SHA-256 token digest lookup (hmac.compare_digest)|
|                         Client clearance may ONLY narrow, never widen   |
|  2. Pre-Filter (RBAC) : Filter chunks BEFORE scoring (no leakage)       |
|  3. hybrid_search.py  : BM25Okapi + TF-IDF (1,2-gram) Cosine + RRF(k=60)|
|  4. ingest.py         : MarkItDown / PyPDF / Tesseract OCR + Chunking   |
|  5. rbac_audit.py     : Orphan/duplicate/clearance integrity check      |
+------------------------------------+------------------------------------+
                                     | Top-K Cited Chunks + Audit JSONL
                                     v
+-------------------------------------------------------------------------+
|        OpenAI-Compatible LLM API  +  Query & RBAC Audit Logs (.jsonl)   |
+-------------------------------------------------------------------------+
```

---

## Tech Stack

- **Backend & Retrieval:** Python 3.11+, `rank-bm25`, `scikit-learn` (TF-IDF Cosine), `markitdown`, `pypdf`, `pytesseract`, `Pillow`
- **Security & Auditing:** SHA-256 Bearer token hashing (`hashlib`, `hmac.compare_digest`), atomic temp-file writes, JSONL query audit trail (`data/query_audit_log.jsonl`), periodic index audit (`data/rbac_audit_log.json`)
- **Orchestration:** n8n Webhook & Schedule workflows (sanitized templates in `n8n/templates/`)
- **Frontend:** React 19, TypeScript, Vite (`vite-plugin-singlefile`), Tailwind CSS v4, Lucide Icons

---

## Security & RBAC Design

- **Zero Trust on Client Headers:** `X-EVREN-Clearance` and UI `accessFilter` can only *narrow* a principal's scope (`effective_clearance()`). Authority is resolved exclusively from `Authorization: Bearer <token>` hashed with SHA-256 and matched in `config/principals.json` (excluded from Git).
- **Pre-Retrieval Filtering:** Ineligible chunks are dropped *before* BM25/TF-IDF statistics are computed, preventing both unauthorized content retrieval and corpus-frequency side-channel leakage.
- **Injection-Safe Execution:** n8n passes requests via base64 (`--payload-b64`) validated against `^[A-Za-z0-9+/]+={0,2}$` or via `stdin`, eliminating shell argument injection.
- **No Secrets in Repo:** Use `.env.example` and `config/principals.example.json` as templates.

---

## Setup & Quickstart

### 1. Python Backend

```bash
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Create a local principals store and issue API keys (never commit `config/principals.json`):

```bash
python backend/manage_keys.py add --name analyst_internal --clearance "Kurum İçi"
python backend/manage_keys.py add --name analyst_restricted --clearance "Kısıtlı"
```

Ingest the included synthetic technical specifications:

```bash
python backend/ingest.py --file data/sample_docs/Trafo_Jenerator_Teknik_Sartnamesi.md --clearance "Genel"
python backend/ingest.py --file data/sample_docs/SCADA_Siber_Guvenlik_Politikasi.md --clearance "Kısıtlı"
```

Run an authenticated hybrid query via `stdin`:

```bash
echo '{"query": "Topraklama direnci ve jenerator gucu nedir?", "token": "YOUR_TOKEN_HERE", "top_k": 3}' | python backend/hybrid_search.py
```

Run the RBAC & index integrity audit:

```bash
python backend/rbac_audit.py
```

### 2. Frontend UI (Demo & Live Modes)

```bash
npm install
npm run build
npx serve dist
```

- **Demo Mode:** Runs entirely in-browser with synthetic engineering specifications and simulated pipeline metrics (no backend required).
- **Live Mode:** Connects to the n8n webhooks (`n8n/templates/`).

---

## Project Structure

```text
rbac-hybrid-rag-platform/
├── backend/
│   ├── hybrid_search.py        # Pre-filtered BM25 + TF-IDF Cosine + RRF engine
│   ├── ingest.py               # MarkItDown, PyPDF & Tesseract OCR chunking pipeline
│   ├── manage_keys.py          # CLI tool for SHA-256 Bearer key management
│   ├── rbac_audit.py           # Index integrity & clearance distribution auditor
│   └── security.py             # Token verification, clearance narrowing, audit logging
├── config/
│   └── principals.example.json # Template for server-side SHA-256 principal store
├── data/
│   └── sample_docs/            # Synthetic engineering specifications (.md)
├── n8n/
│   └── templates/              # Sanitized n8n workflow templates (no hardcoded keys/paths)
├── scripts/
│   └── copy-routes.mjs         # Static route generator for single-file SPA build
├── src/                        # React 19 + TypeScript frontend
├── .env.example                # Environment variable template
├── .gitignore
├── package.json
├── requirements.txt
└── vite.config.ts
```
