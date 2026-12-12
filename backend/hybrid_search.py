#!/usr/bin/env python3
"""EVREN-RAG Hybrid Search (BM25 + Semantic TF-IDF + RBAC Filter + RRF Rerank).

Input: one JSON object on stdin
  {"query": "...", "token": "<bearer token>", "requested_clearance": "Kurum İçi", "top_k": 5}
Clearance comes from the token's server-side principal; requested_clearance can only narrow it.
"""
import argparse
import json
import re
import sys
import time
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
from pathlib import Path

from rank_bm25 import BM25Okapi
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parents[1]
STORE_PATH = ROOT / "data" / "index_store.json"

from security import SecurityError, audit_query, can_access, effective_clearance, emit_error, read_request, require_principal

MAX_QUERY_CHARS = 2000
MAX_TOP_K = 20


def tokenize(text: str):
    return re.findall(r"[a-zA-Z0-9çğıöşüÇĞİÖŞÜ]+", text.lower())


def main():
    parser = argparse.ArgumentParser(description="EVREN-RAG Hybrid Search (JSON request on stdin or --payload-b64)")
    parser.add_argument("--payload-b64", help="Base64-encoded JSON request (n8n Execute Command)")
    args = parser.parse_args()
    try:
        payload = read_request(args.payload_b64)
        principal = require_principal(payload.get("token"))
        query = payload.get("query")
        if not isinstance(query, str) or not query.strip():
            raise SecurityError("invalid_query", "Sorgu metni boş olamaz.")
        if len(query) > MAX_QUERY_CHARS:
            raise SecurityError("invalid_query", f"Sorgu en fazla {MAX_QUERY_CHARS} karakter olabilir.")
        try:
            top_k = int(payload.get("top_k", 5))
        except (TypeError, ValueError):
            top_k = 5
        top_k = max(1, min(MAX_TOP_K, top_k))
    except SecurityError as err:
        emit_error(err)
    clearance = effective_clearance(principal, payload.get("requested_clearance"))
    run(query, clearance, top_k, principal)


def run(query: str, clearance: str, top_k: int, principal: dict):
    t0 = time.perf_counter()
    if not STORE_PATH.exists():
        print(json.dumps({
            "retrieval_ms": 0,
            "bm25_skoru": 0.0,
            "semantic_skoru": 0.0,
            "rerank_skoru": 0.0,
            "kullanilan_parcalar": [],
            "context_text": "",
        }, ensure_ascii=False))
        return

    store = json.loads(STORE_PATH.read_text(encoding="utf-8"))

    # RBAC pre-filtering at retrieval stage (clearance resolved server-side)
    eligible = [c for c in store.get("chunks", []) if can_access(clearance, c.get("erisim_seviyesi"))]
    if not eligible:
        elapsed = round((time.perf_counter() - t0) * 1000, 2)
        print(json.dumps({
            "retrieval_ms": elapsed,
            "bm25_skoru": 0.0,
            "semantic_skoru": 0.0,
            "rerank_skoru": 0.0,
            "kullanilan_parcalar": [],
            "context_text": "",
        }, ensure_ascii=False))
        return

    corpus_tokens = [tokenize(c["text"]) for c in eligible]
    query_tokens = tokenize(query)

    # BM25 scores
    bm25 = BM25Okapi(corpus_tokens)
    bm25_scores = bm25.get_scores(query_tokens) if query_tokens else [0.0] * len(eligible)

    # Semantic (char/word TF-IDF cosine similarity)
    texts = [c["text"] for c in eligible]
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
    tfidf_matrix = vectorizer.fit_transform(texts + [query])
    sem_scores = cosine_similarity(tfidf_matrix[-1], tfidf_matrix[:-1]).flatten()

    # Rank orders for RRF (Reciprocal Rank Fusion)
    n = len(eligible)
    bm25_order = sorted(range(n), key=lambda i: bm25_scores[i], reverse=True)
    sem_order = sorted(range(n), key=lambda i: sem_scores[i], reverse=True)

    bm25_rank = {idx: rank + 1 for rank, idx in enumerate(bm25_order)}
    sem_rank = {idx: rank + 1 for rank, idx in enumerate(sem_order)}

    k_rrf = 60.0
    scored = []
    for i, chunk in enumerate(eligible):
        rrf = (1.0 / (k_rrf + bm25_rank[i])) + (1.0 / (k_rrf + sem_rank[i]))
        scored.append({
            "doc_id": chunk["doc_id"],
            "sayfa_no": chunk["sayfa_no"],
            "erisim_seviyesi": chunk["erisim_seviyesi"],
            "bm25_score": round(float(bm25_scores[i]), 4),
            "semantic_score": round(float(sem_scores[i]), 4),
            "rrf_score": round(float(rrf), 6),
            "text": chunk["text"],
        })

    scored.sort(key=lambda x: x["rrf_score"], reverse=True)
    top_chunks = scored[: top_k]
    elapsed = round((time.perf_counter() - t0) * 1000, 2)
    audit_query({
        "principal": principal["name"],
        "clearance": clearance,
        "query_chars": len(query),
        "returned_chunks": [c["doc_id"] + "#" + str(c["sayfa_no"]) for c in top_chunks],
    })

    context_lines = [
        f"[{c['doc_id']}, Sayfa {c['sayfa_no']}] ({c['erisim_seviyesi']}): {c['text']}"
        for c in top_chunks
    ]

    print(json.dumps({
        "retrieval_ms": elapsed,
        "principal": principal["name"],
        "effective_clearance": clearance,
        "bm25_skoru": top_chunks[0]["bm25_score"] if top_chunks else 0.0,
        "semantic_skoru": top_chunks[0]["semantic_score"] if top_chunks else 0.0,
        "rerank_skoru": top_chunks[0]["rrf_score"] if top_chunks else 0.0,
        "kullanilan_parcalar": top_chunks,
        "context_text": "\n\n".join(context_lines),
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
