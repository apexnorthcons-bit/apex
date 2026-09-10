"""Extract the current CAD price from a Home Depot Canada product page.

homedepot.ca server-renders the product data into the page HTML (no JS, no API
key). Every product page carries a JSON blob shaped like:

    "summary":"/product/<slug>/<id>","manufacturer":"<brand>",
    "price":{"currencyIso":"CAD","value":16.52,"priceType":"BUY","formattedValue":"$16.52"}

Some pages also expose schema.org microdata (<span itemprop="price">16.52</span>)
and an availability link.

Fetching goes through the ``curl`` binary when available (its HTTP/2 + TLS
fingerprint clears homedepot.ca's edge reliably; Python's urllib gets silently
tar-pitted), with a urllib fallback and a few retries.
"""

from __future__ import annotations

import random
import re
import shutil
import subprocess
import time
import urllib.request
from urllib.parse import urlparse

UA_POOL = [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
]


def product_id_from_url(url: str) -> str | None:
    m = re.search(r"/(\d{6,})(?:[/?#]|$)", str(url))
    return m.group(1) if m else None


def is_homedepot_ca(url: str) -> bool:
    try:
        host = (urlparse(url).hostname or "").lower()
    except ValueError:
        return False
    return host in {"homedepot.ca", "www.homedepot.ca"}


def parse_price(html: str, product_id: str | None) -> dict:
    price: float | None = None
    currency = "CAD"

    if product_id:
        m = re.search(
            r'"summary":"[^"]*/' + re.escape(product_id)
            + r'","manufacturer":"[^"]*","price":\{"currencyIso":"([A-Z]{3})",'
            r'"value":([0-9]+(?:\.[0-9]+)?)',
            html,
        )
        if m:
            currency, price = m.group(1), float(m.group(2))

    if price is None:
        m = re.search(r'<span itemprop="price">\s*([0-9]+(?:\.[0-9]+)?)\s*</span>', html)
        if m:
            price = float(m.group(1))

    if price is None:
        m = re.search(
            r'"currencyIso":"CAD","value":([0-9]+(?:\.[0-9]+)?),"priceType":"BUY"', html
        )
        if m:
            price = float(m.group(1))

    in_stock: bool | None = None
    m = re.search(r'itemprop="availability"\s+href="https?://schema\.org/(\w+)"', html)
    if m:
        in_stock = m.group(1).lower() == "instock"

    name: str | None = None
    if product_id:
        m = re.search(r'"code":"' + re.escape(product_id) + r'","name":"([^"]+)"', html)
        if m:
            name = m.group(1)

    return {"price": price, "currency": currency, "in_stock": in_stock, "name": name}


_HEADERS = {
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-CA,en;q=0.9",
    "Cache-Control": "no-cache",
}


def _get_with_curl(url: str, timeout: int) -> str:
    """curl's HTTP/2 + TLS fingerprint gets past homedepot.ca's edge far more
    reliably than Python's urllib, which it often tar-pits (silent read hang)."""
    cmd = [
        "curl", "-sS", "--compressed", "--http2", "--location",
        "--max-time", str(timeout),
        "--retry", "3", "--retry-delay", "4", "--retry-all-errors",
        "-A", random.choice(UA_POOL),
    ]
    for key, value in _HEADERS.items():
        cmd += ["-H", f"{key}: {value}"]
    cmd.append(url)

    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout + 30)
    if proc.returncode != 0:
        raise RuntimeError(f"curl exit {proc.returncode}: {proc.stderr.strip()[:200] or 'no detail'}")
    if not proc.stdout:
        raise RuntimeError("empty response")
    return proc.stdout


def _get_with_urllib(url: str, timeout: int) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": random.choice(UA_POOL), **_HEADERS})
    with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310
        if resp.status != 200:
            raise RuntimeError(f"HTTP {resp.status}")
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, "replace")


def fetch_price(url: str, timeout: int = 45, attempts: int = 3) -> dict:
    product_id = product_id_from_url(url)
    fetch = _get_with_curl if shutil.which("curl") else _get_with_urllib

    last_err: Exception | None = None
    for attempt in range(attempts):
        try:
            html = fetch(url, timeout)
            parsed = parse_price(html, product_id)
            if not parsed["price"] or parsed["price"] <= 0:
                raise RuntimeError("could not find a price on the page")
            parsed["product_id"] = product_id
            parsed["url"] = url
            return parsed
        except Exception as exc:  # noqa: BLE001 - retry transient network/edge errors
            last_err = exc
            if attempt < attempts - 1:
                time.sleep(3 + attempt * 4)

    raise RuntimeError(f"failed after {attempts} attempts: {last_err}")
