import json
import os
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import quote_plus, urlparse

import feedparser
import requests

SEC_USER_AGENT = os.environ.get("SEC_USER_AGENT", "OptionsBot/1.0 (email@example.com)")
NEWS_MAX_ITEMS = 1
SEC_SLEEP_SEC = 0.05

_CIK_CACHE = None
_COMPANY_CACHE = None
_NEWS_CACHE = {}
_FILINGS_CACHE = {}
CACHE_TTL_SEC = 1800


def _load_company_tickers():
    global _CIK_CACHE, _COMPANY_CACHE
    if _CIK_CACHE is not None and _COMPANY_CACHE is not None:
        return _CIK_CACHE, _COMPANY_CACHE
    url = "https://www.sec.gov/files/company_tickers.json"
    resp = requests.get(url, headers={"User-Agent": SEC_USER_AGENT}, timeout=10)
    resp.raise_for_status()
    data = resp.json()
    cik_map = {}
    company_map = {}
    for _, row in data.items():
        ticker = row.get("ticker")
        cik = row.get("cik_str")
        title = row.get("title")
        if not ticker or not cik:
            continue
        cik_map[ticker.upper()] = f"{int(cik):010d}"
        company_map[ticker.upper()] = title
    _CIK_CACHE = cik_map
    _COMPANY_CACHE = company_map
    return cik_map, company_map


def _domain_from_link(link):
    if not link:
        return ""
    try:
        parsed = urlparse(link)
        return parsed.netloc
    except Exception:
        return ""


def fetch_news_for_tickers(tickers):
    _, company_map = _load_company_tickers()
    results = {}
    now = time.time()
    for ticker in tickers:
        cached = _NEWS_CACHE.get(ticker)
        if cached and (now - cached["ts"]) < CACHE_TTL_SEC:
            results[ticker] = cached["items"]
            continue
        query = ticker
        company = company_map.get(ticker)
        if company:
            query = f"{ticker} {company}"
        url = f"https://news.google.com/rss/search?q={quote_plus(query)}"
        try:
            resp = requests.get(url, timeout=2)
            resp.raise_for_status()
            feed = feedparser.parse(resp.text)
        except Exception:
            results[ticker] = []
            continue
        items = []
        for entry in feed.entries[:NEWS_MAX_ITEMS]:
            link = entry.get("link")
            items.append({
                "title": entry.get("title"),
                "published": entry.get("published"),
                "source": getattr(entry.get("source"), "title", None) or _domain_from_link(link),
                "link": link,
            })
        results[ticker] = items
        _NEWS_CACHE[ticker] = {"ts": now, "items": items}
    return results


def fetch_filings_for_tickers(tickers):
    cik_map, _ = _load_company_tickers()
    results = {}
    now = time.time()
    for ticker in tickers:
        cached = _FILINGS_CACHE.get(ticker)
        if cached and (now - cached["ts"]) < CACHE_TTL_SEC:
            results[ticker] = cached["items"]
            continue
        cik = cik_map.get(ticker)
        if not cik:
            results[ticker] = []
            continue
        url = f"https://data.sec.gov/submissions/CIK{cik}.json"
        try:
            resp = requests.get(url, headers={"User-Agent": SEC_USER_AGENT}, timeout=5)
            resp.raise_for_status()
            data = resp.json()
            recent = data.get("filings", {}).get("recent", {})
            forms = recent.get("form", [])
            dates = recent.get("filingDate", [])
            desc = recent.get("primaryDocDescription", [])
            filings = []
            for idx, form in enumerate(forms):
                if form not in ("8-K", "10-Q", "10-K"):
                    continue
                filings.append({
                    "form": form,
                    "filing_date": dates[idx] if idx < len(dates) else None,
                    "description": desc[idx] if idx < len(desc) else None,
                })
                if len(filings) >= 3:
                    break
            results[ticker] = filings
            _FILINGS_CACHE[ticker] = {"ts": now, "items": filings}
        except Exception:
            results[ticker] = []
        time.sleep(SEC_SLEEP_SEC)
    return results


def load_macro_events():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    path = os.path.join(root, "data", "macro_events.json")
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return json.load(handle)
    except Exception:
        return []


def macro_within_48h(events):
    now = datetime.now(timezone.utc)
    cutoff = now + timedelta(hours=48)
    upcoming = []
    for event in events:
        date_str = event.get("date")
        if not date_str:
            continue
        try:
            event_date = datetime.strptime(date_str, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            continue
        if now <= event_date <= cutoff:
            upcoming.append(event)
    return bool(upcoming), upcoming


def build_context_packet(tickers, regime=None):
    news = fetch_news_for_tickers(tickers)
    filings = fetch_filings_for_tickers(tickers)
    events = load_macro_events()
    within_48h, upcoming = macro_within_48h(events)
    return {
        "news": news,
        "filings": filings,
        "macro_within_48h": within_48h,
        "macro_events_next": upcoming,
        "regime": regime or {},
    }
