# Material price refresh

`refresh_prices.py` keeps the **materials catalog** costs current by scraping the
price straight off each item's Home Depot Canada product page.

- Pure Python, no pip deps for the scrape itself. `hd_price.py` shells out to
  `curl` (falls back to urllib) because homedepot.ca silently tar-pits plain
  Python requests; it retries a few times on transient failures.
- homedepot.ca server-renders the price into the page HTML — no paid API.
- `firebase-admin` is the only dependency, used to write prices back to Firestore.
- Refreshes the **10 stalest** catalog items that have a `sourceUrl` per run, so a
  catalog of ~30 items fully refreshes every 3 days at one run/day.
- Writes `unitCost` + `costUpdatedAt` only when the price actually changed; always
  stamps `priceCheckedAt` so items rotate through the queue.

## What a catalog item needs

A `sourceUrl` — a **Home Depot Canada product URL**. Items without one are left
alone (update those by hand). 17 of the 18 starter items ship with one.

- **Empty catalog**: `python scripts/refresh_prices.py --seed` (or the app's
  "Load starter catalog" button).
- **New / manual items**: in the app, **Materials → edit → Home Depot Canada URL**.
- **Seeded an older version** (names don't match): clear the `materials`
  collection in the Firestore console, then `--seed` again. `--backfill-urls`
  attaches URLs by name for anything that still matches.

## One-time setup

### 1. Service-account key

The script uses the Firebase Admin SDK (bypasses security rules).

Firebase Console → **Project settings → Service accounts → Generate new private
key**. Save the JSON as `serviceAccount.json` in the repo root (git-ignored).

### 2. Run it

```bash
pip install -r scripts/requirements.txt

python scripts/refresh_prices.py --list                # show the whole catalog
python scripts/refresh_prices.py --seed                # write the starter catalog (empty collection only)
python scripts/refresh_prices.py                       # refresh up to 10 stalest
python scripts/refresh_prices.py --limit 100           # refresh everything now
python scripts/refresh_prices.py --dry                 # report only, write nothing
python scripts/refresh_prices.py --url "<hd-url>"      # test the parser on one URL
python scripts/refresh_prices.py --backfill-urls       # attach starter URLs to items by name
```

`--seed` picks the org automatically when there's one admin user; otherwise pass
`--org <orgId>` (your Firebase Auth UID). The starter list lives in
`src/lib/starterCatalog.json` — the same file the app's "Load starter catalog"
button uses.

## Daily automation (GitHub Actions — free)

`.github/workflows/refresh-prices.yml` runs the script every day at 12:00 UTC
(and on demand via **Actions → Refresh material prices → Run workflow**).

Add one repo secret: **Settings → Secrets and variables → Actions → New secret**

| Name | Value |
|------|-------|
| `FIREBASE_SERVICE_ACCOUNT` | the entire contents of `serviceAccount.json` |

No Blaze plan, no server, no API key.

## If a fetch starts failing

- **Timeout / "failed after 3 attempts" locally** — homedepot.ca is throttling
  your IP. Wait a while, or just let the daily GitHub Action run it from a
  different IP. `curl` must be on PATH (it is on macOS and GitHub runners).
- **"could not find a price on the page"** — Home Depot changed their markup.
  Check with `--url`; the three fallback patterns in `hd_price.py` (`"summary"`
  JSON anchor → `itemprop="price"` microdata → first `BUY` price) need updating.

Either way the script records the reason on the item as `priceError` and moves on.
