#!/usr/bin/env python3
"""Manage EVREN-RAG API keys (principals) stored in config/principals.json.

Only SHA-256 hashes are stored. A new key is printed once and cannot be
recovered later.

  python backend/manage_keys.py add --name ali --clearance "Kurum İçi"
  python backend/manage_keys.py list
  python backend/manage_keys.py revoke --name ali
  python backend/manage_keys.py set-default --name ali   # token'sız istekler bu kullanıcıyla çalışır
  python backend/manage_keys.py set-default --none       # varsayılanı kaldır (token zorunlu)
"""
import argparse
import json
import secrets
import sys
from datetime import datetime, timezone

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from security import PRINCIPALS_PATH, hash_token, load_principals, normalize_level, save_principals


def main():
    parser = argparse.ArgumentParser(description="EVREN-RAG API key management")
    sub = parser.add_subparsers(dest="cmd", required=True)
    add = sub.add_parser("add")
    add.add_argument("--name", required=True)
    add.add_argument("--clearance", required=True, help="Genel | Kurum İçi | Kısıtlı")
    sub.add_parser("list")
    rev = sub.add_parser("revoke")
    rev.add_argument("--name", required=True)
    dft = sub.add_parser("set-default")
    grp = dft.add_mutually_exclusive_group(required=True)
    grp.add_argument("--name")
    grp.add_argument("--none", action="store_true")
    args = parser.parse_args()

    principals = load_principals()

    if args.cmd == "add":
        level = normalize_level(args.clearance)
        if not level:
            sys.exit("Geçersiz erişim seviyesi. Genel | Kurum İçi | Kısıtlı")
        if any(p.get("name") == args.name for p in principals):
            sys.exit(f"'{args.name}' zaten var. Önce revoke edin.")
        token = "evr_" + secrets.token_urlsafe(32)
        principals.append({
            "name": args.name,
            "clearance": level,
            "key_sha256": hash_token(token),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        save_principals(principals)
        print(f"Anahtar oluşturuldu ({args.name}, {level}). Bir daha gösterilmeyecek:")
        print(token)
    elif args.cmd == "list":
        print(json.dumps(
            [{k: v for k, v in p.items() if k != "key_sha256"} for p in principals],
            ensure_ascii=False, indent=2,
        ))
        print(f"Dosya: {PRINCIPALS_PATH}", file=sys.stderr)
    elif args.cmd == "revoke":
        remaining = [p for p in principals if p.get("name") != args.name]
        if len(remaining) == len(principals):
            sys.exit(f"'{args.name}' bulunamadı.")
        save_principals(remaining)
        print(f"'{args.name}' iptal edildi.")
    elif args.cmd == "set-default":
        if not args.none and not any(p.get("name") == args.name for p in principals):
            sys.exit(f"'{args.name}' bulunamadı.")
        for p in principals:
            p.pop("default", None)
            if not args.none and p.get("name") == args.name:
                p["default"] = True
        save_principals(principals)
        print("Varsayılan kaldırıldı; token zorunlu." if args.none else f"Token'sız istekler artık '{args.name}' ile çalışır.")


if __name__ == "__main__":
    main()
