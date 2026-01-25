import os
import json
import time
import math
import socket
from datetime import datetime, date, timezone

import pytz
import requests
import numpy as np
import pandas as pd
import yfinance as yf

# ============================================================
# CSP DATA COLLECTOR AGENT (Pi)
#
# Goal: cache option chains for browsing/filtering in the web app
#  - NO trading filters (no tax, no delta bands, no collateral caps)
#  - Pull 0-60 DTE expiries
#  - Pull a bounded number of strikes around spot
#  - Post to backend cache endpoints
#
# Required env vars (at least one):
#   CACHE_CHAIN_URL        http://<server>:5051/api/cache/upsert_chain
#
# Optional:
#   CACHE_UNDERLYING_URL   http://<server>:5051/api/cache/upsert_underlying
#   CACHE_TOKEN            Bearer token
#   DATA_MODE              strict | relaxed (relaxed allows last close when market closed)
#
# Tuning:
#   CHAIN_DTE_MIN               default 0
#   CHAIN_DTE_MAX               default 60
#   STRIKE_BAND_PCT             default 0.15  (±15% around spot)
#   OTM_ONLY                    default 1     (puts strike < spot)
#   MAX_STRIKES_PER_EXPIRY      default 35
#   MIN_BID_ASK_GT_ZERO         default 1     (drop rows with bid/ask <= 0)
#   MAX_SPREAD_PCT              default 0.50  (loose sanity cap)
#   MIN_OI                      default 0     (0 means do not filter)
#   SLEEP_SECS_PER_TICKER       default 0.5
#   SLEEP_SECS_PER_EXPIRY       default 0.1
# ============================================================

DEVICE_ID = socket.gethostname()
NY_TZ = pytz.timezone("America/New_York")

CACHE_CHAIN_URL = os.getenv("CACHE_CHAIN_URL", "").strip()
CACHE_CHAIN_URLS = os.getenv("CACHE_CHAIN_URLS", "").strip()
CACHE_UNDERLYING_URL = os.getenv("CACHE_UNDERLYING_URL", "").strip()
CACHE_UNDERLYING_URLS = os.getenv("CACHE_UNDERLYING_URLS", "").strip()
CACHE_TOKEN = os.getenv("CACHE_TOKEN", "").strip()

DATA_MODE = os.getenv("DATA_MODE", "relaxed").strip().lower()  # strict | relaxed

CHAIN_DTE_MIN = int(os.getenv("CHAIN_DTE_MIN", "0"))
CHAIN_DTE_MAX = int(os.getenv("CHAIN_DTE_MAX", "60"))

STRIKE_BAND_PCT = float(os.getenv("STRIKE_BAND_PCT", "0.15"))  # ± around spot
OTM_ONLY = os.getenv("OTM_ONLY", "1").strip() == "1"
MAX_STRIKES_PER_EXPIRY = int(os.getenv("MAX_STRIKES_PER_EXPIRY", "35"))

MIN_BID_ASK_GT_ZERO = os.getenv("MIN_BID_ASK_GT_ZERO", "1").strip() == "1"
MAX_SPREAD_PCT = float(os.getenv("MAX_SPREAD_PCT", "0.50"))  # loose sanity
MIN_OI = int(os.getenv("MIN_OI", "0"))  # 0 means no filter

SLEEP_SECS_PER_TICKER = float(os.getenv("SLEEP_SECS_PER_TICKER", "0.5"))
SLEEP_SECS_PER_EXPIRY = float(os.getenv("SLEEP_SECS_PER_EXPIRY", "0.1"))

# Universe (your expanded list)
CSP_UNIVERSE = [
    # ETFs (10)
    "SPY","QQQ","IWM","DIA","XLK","XLF","XLE","XLV","XLP","SMH",

    # Mega cap and core tech (12)
    "AAPL","MSFT","AMZN","NVDA","GOOGL","META","TSLA","AMD","AVGO","ORCL","ADBE","CRM",

    # Comm and consumer internet (4)
    "NFLX","DIS","CMCSA","CSCO",

    # Payments and fintech (6)
    "V","MA","PYPL","SQ","SOFI","HOOD",

    # Financials (8)
    "JPM","BAC","WFC","C","GS","MS","SCHW","BLK",

    # Industrials (8)
    "CAT","DE","BA","GE","HON","UPS","LMT","RTX",

    # Energy (5)
    "XOM","CVX","COP","SLB","OXY",

    # Materials (3)
    "LIN","APD","FCX",

    # Healthcare and pharma (8)
    "JNJ","LLY","PFE","MRK","ABBV","UNH","TMO","ABT",

    # Staples (6)
    "PG","KO","PEP","COST","WMT","MDLZ",

    # Discretionary and auto (6)
    "HD","LOW","NKE","SBUX","MCD","F",

    # Software and security (7)
    "NOW","SNOW","PLTR","SHOP","UBER","PANW","CRWD",

    # Semis and AI infra extras (6)
    "TSM","MU","QCOM","AMAT","LRCX","ASML",

    # REITs and utilities (6)
    "AMT","PLD","O","NEE","DUK","SO",

    # Higher IV liquid names (5)
    "COIN","DKNG","RIOT","RBLX","ROKU"
]

# -------------------------- helpers --------------------------

def _auth_headers():
    h = {"Content-Type": "application/json"}
    if CACHE_TOKEN:
        h["Authorization"] = f"Bearer {CACHE_TOKEN}"
    return h


def _url_candidates(primary_url, urls_csv):
    urls = []
    if primary_url:
        urls.append(primary_url)
    if urls_csv:
        urls.extend([url.strip() for url in urls_csv.split(",") if url.strip()])
    seen = set()
    unique = []
    for url in urls:
        if url in seen:
            continue
        seen.add(url)
        unique.append(url)
    return unique

def is_market_open():
    now_ny = datetime.now(NY_TZ)
    if now_ny.weekday() >= 5:
        return False, f"Weekend (NY time: {now_ny.strftime('%Y-%m-%d %H:%M:%S')})"
    market_open = now_ny.replace(hour=9, minute=30, second=0, microsecond=0).time()
    market_close = now_ny.replace(hour=16, minute=0, second=0, microsecond=0).time()
    if not (market_open <= now_ny.time() <= market_close):
        return False, f"Outside regular hours (NY time: {now_ny.strftime('%H:%M:%S')})"
    return True, f"Market open (NY time: {now_ny.strftime('%Y-%m-%d %H:%M:%S')})"

def to_float(x):
    if isinstance(x, (pd.Series, pd.Index)):
        if len(x) == 0:
            return float("nan")
        x = x.iloc[-1]
    if hasattr(x, "item"):
        try:
            return float(x.item())
        except Exception:
            pass
    return float(x)

def compute_rsi(prices, period=14):
    delta = prices.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    return rsi

def compute_macd(prices, fast=12, slow=26, signal=9):
    ema_fast = prices.ewm(span=fast, adjust=False).mean()
    ema_slow = prices.ewm(span=slow, adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    hist = macd_line - signal_line
    return macd_line, signal_line, hist

def get_last_close_spot(ticker):
    try:
        d = yf.download(ticker, period="10d", interval="1d", progress=False, auto_adjust=False)
        if d is not None and not d.empty:
            px = float(d["Close"].iloc[-1])
            if px > 0 and not math.isnan(px):
                return px, "last_close_daily"
    except Exception:
        pass
    return None, "unavailable"

def get_live_spot(ticker, allow_stale_fallback=True):
    # 1) fast_info last_price
    try:
        fi = yf.Ticker(ticker).fast_info
        lp = fi.get("last_price", None)
        if lp is not None:
            lp = float(lp)
            if lp > 0 and not math.isnan(lp):
                return lp, "fast_info.last_price", False
    except Exception:
        pass

    # 2) intraday 1m
    try:
        intraday = yf.Ticker(ticker).history(period="1d", interval="1m")
        if intraday is not None and not intraday.empty:
            px = float(intraday["Close"].iloc[-1])
            if px > 0 and not math.isnan(px):
                return px, "history_1m.close[-1]", False
    except Exception:
        pass

    # 3) fallback to last close
    if allow_stale_fallback:
        px, src = get_last_close_spot(ticker)
        if px is not None:
            return px, src, True

    return None, "unavailable", True

def get_daily_indicators(ticker, hist_days=260):
    data = yf.download(
        ticker,
        period=f"{hist_days}d",
        interval="1d",
        progress=False,
        auto_adjust=False
    )
    if data is None or data.empty or len(data) < 60:
        return None

    close = data["Close"]
    ema20 = close.ewm(span=20, adjust=False).mean()
    sma50 = close.rolling(50).mean()
    sma200 = close.rolling(200).mean()

    rsi = compute_rsi(close)
    macd_line, macd_signal, macd_hist = compute_macd(close)

    rets = close.pct_change().dropna()
    if len(rets) < 40:
        rv_20 = float("nan")
        vol_rank = float("nan")
    else:
        roll_vol = rets.rolling(20).std().dropna() * math.sqrt(252)
        rv_20 = to_float(roll_vol.iloc[-1])
        ref = roll_vol[-60:]
        vol_rank = to_float((ref <= rv_20).mean() * 100.0) if len(ref) > 0 else float("nan")

    sma200_last = to_float(sma200.iloc[-1])
    sma200_val = sma200_last if not math.isnan(sma200_last) else float("nan")

    return {
        "ema20": to_float(ema20.iloc[-1]),
        "sma50": to_float(sma50.iloc[-1]),
        "sma200": sma200_val,
        "rsi": to_float(rsi.iloc[-1]),
        "macd_line": to_float(macd_line.iloc[-1]),
        "macd_signal": to_float(macd_signal.iloc[-1]),
        "macd_hist": to_float(macd_hist.iloc[-1]),
        "rv20": rv_20,
        "vol_rank": vol_rank,
    }

def select_strikes_around_spot(puts_df: pd.DataFrame, spot: float):
    """
    Keep strikes within +/- STRIKE_BAND_PCT around spot.
    For puts browsing, OTM-only is usually what you want.
    Then cap to MAX_STRIKES_PER_EXPIRY strikes, closest to spot first.
    """
    if puts_df is None or puts_df.empty:
        return pd.DataFrame()

    lower = spot * (1.0 - STRIKE_BAND_PCT)
    upper = spot * (1.0 + STRIKE_BAND_PCT)

    df = puts_df.copy()
    df = df[(df["strike"] >= lower) & (df["strike"] <= upper)]

    if OTM_ONLY:
        df = df[df["strike"] < spot]

    if df.empty:
        return df

    # Distance to spot so we keep closest strikes
    df["dist"] = (spot - df["strike"]).abs()

    # Sort by closeness, then prefer higher OI if present
    if "openInterest" in df.columns:
        df["oi_sort"] = df["openInterest"].fillna(0)
        df = df.sort_values(["dist", "oi_sort"], ascending=[True, False])
        df = df.drop(columns=["oi_sort"])
    else:
        df = df.sort_values(["dist"], ascending=[True])

    df = df.head(MAX_STRIKES_PER_EXPIRY).copy()
    df = df.drop(columns=["dist"])
    return df

def build_put_rows(df: pd.DataFrame):
    """
    Convert yfinance chain puts df into compact JSON rows.
    Applies only loose sanity checks (optional).
    """
    rows = []
    if df is None or df.empty:
        return rows

    for _, r in df.iterrows():
        try:
            strike = float(r["strike"])
        except Exception:
            continue

        bid = r.get("bid", None)
        ask = r.get("ask", None)

        if bid is not None and not pd.isna(bid):
            bid = float(bid)
        else:
            bid = None

        if ask is not None and not pd.isna(ask):
            ask = float(ask)
        else:
            ask = None

        if MIN_BID_ASK_GT_ZERO:
            if bid is None or ask is None or bid <= 0 or ask <= 0:
                continue

        spread_pct = None
        if bid is not None and ask is not None and bid > 0 and ask > 0:
            mid = (bid + ask) / 2.0
            if mid > 0:
                spread_pct = (ask - bid) / mid
                if spread_pct > MAX_SPREAD_PCT:
                    continue

        oi = r.get("openInterest", None)
        if oi is not None and not pd.isna(oi):
            try:
                oi = int(oi)
            except Exception:
                oi = None
        else:
            oi = None

        if MIN_OI > 0 and (oi is None or oi < MIN_OI):
            continue

        iv = r.get("impliedVolatility", None)
        if iv is not None and not pd.isna(iv):
            try:
                iv = float(iv)
            except Exception:
                iv = None
        else:
            iv = None

        last_price = r.get("lastPrice", None)
        if last_price is not None and not pd.isna(last_price):
            try:
                last_price = float(last_price)
            except Exception:
                last_price = None
        else:
            last_price = None

        row = {
            "strike": strike,
            "bid": bid,
            "ask": ask,
            "oi": oi,
            "iv": iv,
            "last_price": last_price,
            "spread_pct": round(float(spread_pct), 4) if spread_pct is not None else None,
        }
        rows.append(row)

    # Sort strikes descending for nicer browsing
    rows.sort(key=lambda x: x["strike"], reverse=True)
    return rows

# -------------------------- posting --------------------------

def post_underlying(ticker: str, ts_utc: str, spot: float, spot_src: str, metrics: dict, spot_is_stale: bool):
    urls = _url_candidates(CACHE_UNDERLYING_URL, CACHE_UNDERLYING_URLS)
    if not urls:
        return
    payload = {
        "device_id": DEVICE_ID,
        "ticker": ticker,
        "ts_utc": ts_utc,
        "spot": float(spot),
        "spot_src": spot_src,
        "spot_is_stale": bool(spot_is_stale),
        "rsi": metrics.get("rsi") if metrics else None,
        "macd_line": metrics.get("macd_line") if metrics else None,
        "macd_signal": metrics.get("macd_signal") if metrics else None,
        "ema20": metrics.get("ema20") if metrics else None,
        "sma50": metrics.get("sma50") if metrics else None,
        "sma200": metrics.get("sma200") if metrics else None,
        "rv20": metrics.get("rv20") if metrics else None,
        "vol_rank": metrics.get("vol_rank") if metrics else None,
    }
    last_err = None
    for url in urls:
        try:
            r = requests.post(url, json=payload, headers=_auth_headers(), timeout=30)
            if r.status_code < 300:
                return
            last_err = f"{r.status_code} {r.text[:200]}"
        except requests.RequestException as exc:
            last_err = str(exc)
    if last_err:
        print(f"Underlying POST failed {ticker}: {last_err}")

def post_chain(ticker: str, expiry: str, ts_utc: str, spot: float, puts_rows: list):
    urls = _url_candidates(CACHE_CHAIN_URL, CACHE_CHAIN_URLS)
    if not urls:
        return
    payload = {
        "device_id": DEVICE_ID,
        "ticker": ticker,
        "expiry": expiry,
        "ts_utc": ts_utc,
        "spot": float(spot),
        "puts": puts_rows,
    }
    last_err = None
    for url in urls:
        try:
            r = requests.post(url, json=payload, headers=_auth_headers(), timeout=120)
            if r.status_code < 300:
                return
            last_err = f"{r.status_code} {r.text[:200]}"
        except requests.RequestException as exc:
            last_err = str(exc)
    if last_err:
        print(f"Chain POST failed {ticker} {expiry}: {last_err}")

# -------------------------- main loop --------------------------

def run_once():
    market_open, market_msg = is_market_open()
    allow_stale = (DATA_MODE != "strict")

    if (not market_open) and (DATA_MODE == "strict"):
        print(f"{market_msg} | DATA_MODE=strict -> skipping run")
        return

    print(f"{market_msg} | DATA_MODE={DATA_MODE}")

    today = date.today()

    for ticker in CSP_UNIVERSE:
        ts_utc = datetime.now(timezone.utc).isoformat()

        spot, spot_src, spot_is_stale = get_live_spot(ticker, allow_stale_fallback=allow_stale)
        if spot is None:
            print(f"{ticker}: no spot, skip")
            time.sleep(SLEEP_SECS_PER_TICKER)
            continue

        metrics = get_daily_indicators(ticker)

        # Post underlying snapshot (optional but recommended)
        try:
            post_underlying(ticker, ts_utc, spot, spot_src, metrics, spot_is_stale)
        except Exception as e:
            print(f"{ticker}: post_underlying error: {e}")

        # Pull options expiries and cache 0-60 DTE
        try:
            tk = yf.Ticker(ticker)
            expiries = tk.options
        except Exception as e:
            print(f"{ticker}: options error: {e}")
            time.sleep(SLEEP_SECS_PER_TICKER)
            continue

        for exp_str in expiries:
            try:
                exp_date = datetime.strptime(exp_str, "%Y-%m-%d").date()
            except Exception:
                continue

            dte = (exp_date - today).days
            if dte < CHAIN_DTE_MIN or dte > CHAIN_DTE_MAX:
                continue

            try:
                chain = tk.option_chain(exp_str)
                puts = chain.puts
            except Exception as e:
                print(f"{ticker} {exp_str}: chain error: {e}")
                continue

            if puts is None or puts.empty:
                continue

            sel = select_strikes_around_spot(puts, spot)
            rows = build_put_rows(sel)

            # If selection ended up empty, do not spam backend
            if not rows:
                continue

            try:
                post_chain(ticker, exp_str, ts_utc, spot, rows)
            except Exception as e:
                print(f"{ticker} {exp_str}: post_chain error: {e}")

            time.sleep(SLEEP_SECS_PER_EXPIRY)

        print(f"{ticker}: done (spot {spot:.2f}, cached expiries in {CHAIN_DTE_MIN}-{CHAIN_DTE_MAX} DTE)")
        time.sleep(SLEEP_SECS_PER_TICKER)

def main():
    if not (_url_candidates(CACHE_CHAIN_URL, CACHE_CHAIN_URLS)
            or _url_candidates(CACHE_UNDERLYING_URL, CACHE_UNDERLYING_URLS)):
        print("ERROR: You must set CACHE_CHAIN_URL or CACHE_CHAIN_URLS (and optionally underlying).")
        return

    run_once()

if __name__ == "__main__":
    main()
