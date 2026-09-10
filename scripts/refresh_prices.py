#!/usr/bin/env python3
"""Daily material-price refresh for the buildPro catalog.

Reads catalog items that have a ``sourceUrl`` (a homedepot.ca product link),
re-fetches the current price for the N stalest ones, and writes it back.

Auth: uses the Firebase Admin SDK, so it bypasses Firestore security rules.
Provide a service-account key one of two ways:
  * env  FIREBASE_SERVICE_ACCOUNT  = the full JSON (used by CI), or
  * file ./serviceAccount.json     (or GOOGLE_APPLICATION_CREDENTIALS path)

Usage:
  python scripts/refresh_prices.py                 # refresh up to --limit (10)
  python scripts/refresh_prices.py --dry           # fetch + report, write nothing
  python scripts/refresh_prices.py --url <hd-url>  # test the parser on one URL
  REFRESH_LIMIT=20 python scripts/refresh_prices.py
"""

from __future__ import annotations

import argparse
import json
import os
import random
import sys
import time

from hd_price import fetch_price, is_homedepot_ca

COLLECTION = "materials"
STARTER_CATALOG_PATH = "src/lib/starterCatalog.json"


def money(n) -> str:
    return f"${float(n or 0):.2f}"


def _load_starter() -> list[dict]:
    with open(STARTER_CATALOG_PATH, encoding="utf-8") as fh:
        return json.load(fh)


def _resolve_org(db, given: str | None) -> tuple[str, str]:
    """(orgId, userId) to stamp on seeded docs."""
    if given:
        return given, given
    from google.cloud.firestore_v1.base_query import FieldFilter

    admins = [
        (d.to_dict() or {}) | {"id": d.id}
        for d in db.collection("users")
        .where(filter=FieldFilter("orgRole", "==", "admin"))
        .stream()
    ]
    if len(admins) == 1:
        a = admins[0]
        return a.get("orgId") or a["id"], a.get("uid") or a["id"]
    sys.exit(
        "Could not pick an org automatically "
        f"({len(admins)} admin users). Pass --org <orgId> "
        "(your Firebase Auth UID; see Authentication - Users)."
    )


def _seed(db, org_arg: str | None, dry: bool = False) -> None:
    existing = sum(1 for _ in db.collection(COLLECTION).limit(1).stream())
    if existing:
        sys.exit(
            f"The '{COLLECTION}' collection is not empty. Clear it in the "
            "Firestore console first, or add items individually."
        )

    org_id, user_id = _resolve_org(db, org_arg)
    items = _load_starter()
    print(f"{'Would seed' if dry else 'Seeding'} {len(items)} items under org {org_id}\n")

    if not dry:
        from firebase_admin import firestore

        batch = db.batch()
        for item in items:
            ref = db.collection(COLLECTION).document()
            batch.set(
                ref,
                {
                    **item,
                    "orgId": org_id,
                    "createdBy": user_id,
                    "createdAt": firestore.SERVER_TIMESTAMP,
                    "updatedAt": firestore.SERVER_TIMESTAMP,
                    "costUpdatedAt": firestore.SERVER_TIMESTAMP,
                },
            )
        batch.commit()

    for item in items:
        link = "linked" if item.get("sourceUrl") else "  -   "
        print(f"  [{link}]  {money(item.get('unitCost')):>9}  {item['name']}")
    print(f"\n{'Would write' if dry else 'Wrote'} {len(items)} items.")


def load_credentials() -> dict:
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT")
    if raw:
        return json.loads(raw)
    path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "serviceAccount.json")
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except OSError:
        sys.exit(
            "\nNo Firebase credentials found.\n"
            "  - set FIREBASE_SERVICE_ACCOUNT to the key JSON, or\n"
            f"  - put the key file at {path}\n"
            "See scripts/README.md.\n"
        )


def _backfill_urls(db, path: str, dry: bool = False) -> None:
    with open(path, encoding="utf-8") as fh:
        by_name = {
            it["name"].strip().lower(): it["sourceUrl"]
            for it in json.load(fh)
            if it.get("sourceUrl")
        }

    matched = skipped = 0
    for doc in db.collection(COLLECTION).stream():
        item = doc.to_dict() or {}
        url = by_name.get(str(item.get("name", "")).strip().lower())
        if not url:
            continue
        if item.get("sourceUrl"):
            skipped += 1
            continue
        matched += 1
        print(f"{'would set' if dry else 'set'}  {item.get('name')}  ->  {url}")
        if not dry:
            db.collection(COLLECTION).document(doc.id).update({"sourceUrl": url})

    print(f"\n{matched} item(s) linked, {skipped} already had a URL.")
    if matched == 0:
        print("No names matched. Your catalog names differ from the starter list "
              "(e.g. you seeded an older version) — easiest fix is to clear the "
              "'materials' collection and re-run 'Load starter catalog' in the app.")


def _checked_ts(item: dict) -> float:
    ts = item.get("priceCheckedAt")
    try:
        return ts.timestamp() if ts is not None else 0.0
    except (AttributeError, TypeError):
        return 0.0


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--dry", action="store_true", help="fetch and report, write nothing")
    ap.add_argument("--url", help="test the parser on one Home Depot URL and exit")
    ap.add_argument("--list", action="store_true", help="print every catalog item and exit")
    ap.add_argument(
        "--seed",
        action="store_true",
        help="write the starter catalog (src/lib/starterCatalog.json) and exit",
    )
    ap.add_argument("--org", help="orgId to seed under (default: the sole admin user)")
    ap.add_argument(
        "--limit",
        type=int,
        default=int(os.environ.get("REFRESH_LIMIT", "10")),
        help="max items to refresh this run (default 10)",
    )
    ap.add_argument(
        "--backfill-urls",
        nargs="?",
        const=STARTER_CATALOG_PATH,
        metavar="FILE",
        help="attach sourceUrl to catalog items by name from FILE "
        f"(default {STARTER_CATALOG_PATH}), then exit",
    )
    args = ap.parse_args()

    if args.url:
        print(json.dumps(fetch_price(args.url), indent=2))
        return

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore
    except ModuleNotFoundError:
        sys.exit("firebase-admin is not installed. Run: pip install -r scripts/requirements.txt")

    firebase_admin.initialize_app(credentials.Certificate(load_credentials()))
    db = firestore.client()

    if args.list:
        rows = [(d.to_dict() or {}) | {"id": d.id} for d in db.collection(COLLECTION).stream()]
        print(f"{len(rows)} catalog item(s):\n")
        for r in sorted(rows, key=lambda x: str(x.get("name", ""))):
            has_url = "linked" if r.get("sourceUrl") else "  -   "
            print(f"  [{has_url}]  {money(r.get('unitCost')):>9}  {r.get('name')}")
        with_url = sum(1 for r in rows if r.get("sourceUrl"))
        print(f"\n{with_url} of {len(rows)} have a sourceUrl.")
        return

    if args.seed:
        _seed(db, args.org, dry=args.dry)
        return

    if args.backfill_urls:
        _backfill_urls(db, args.backfill_urls, dry=args.dry)
        return

    candidates = []
    for doc in db.collection(COLLECTION).stream():
        item = doc.to_dict() or {}
        item["id"] = doc.id
        if item.get("sourceUrl") and is_homedepot_ca(item["sourceUrl"]):
            candidates.append(item)

    candidates.sort(key=_checked_ts)
    batch = candidates[: args.limit]

    if not batch:
        print("Nothing to refresh - no catalog items have a homedepot.ca sourceUrl.")
        return

    print(f"Refreshing {len(batch)} item(s){' (dry run)' if args.dry else ''}\n")
    updated = failed = 0

    for item in batch:
        name = item.get("name", item["id"])
        try:
            result = fetch_price(item["sourceUrl"])
            price = result["price"]
            changed = abs(price - float(item.get("unitCost") or 0)) > 0.005

            if not args.dry:
                patch = {
                    "priceCheckedAt": firestore.SERVER_TIMESTAMP,
                    "priceInStock": result["in_stock"],
                    "priceError": firestore.DELETE_FIELD,
                }
                if changed:
                    patch["unitCost"] = price
                    patch["costUpdatedAt"] = firestore.SERVER_TIMESTAMP
                db.collection(COLLECTION).document(item["id"]).update(patch)

            if changed:
                updated += 1
            flag = "updated" if changed else "same   "
            oos = "  (out of stock)" if result["in_stock"] is False else ""
            print(f"{flag}  {name}  {money(item.get('unitCost'))} -> {money(price)}{oos}")
        except Exception as exc:  # noqa: BLE001 - log and move on
            failed += 1
            if not args.dry:
                db.collection(COLLECTION).document(item["id"]).update(
                    {
                        "priceCheckedAt": firestore.SERVER_TIMESTAMP,
                        "priceError": str(exc)[:200],
                    }
                )
            print(f"failed  {name}: {exc}")

        time.sleep(2.5 + random.random() * 2.5)

    print(f"\nDone. {updated} price change(s), {failed} failure(s).")


if __name__ == "__main__":
    main()
