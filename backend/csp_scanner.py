import os
import math
from datetime import datetime, date, time as dt_time

import numpy as np
import pandas as pd
import pytz
import yfinance as yf

# ================== CONFIG ==================

CSP_UNIVERSE = [
    "AMZN", "NVDA", "AAPL", "MSFT", "GOOGL", "META", "AMD",
    "SPY", "QQQ",
    "TSLA", "PLTR", "SHOP",
    "IWM", "XLK", "SMH"
]

TAX_RATE = 0.40
MIN_OI = 200
MAX_SPREAD_PCT = 0.10
MIN_DTE = 3
MAX_DTE = 15
MAX_COLLATERAL = 30000

CANDIDATE_DELTA_LOW = 0.08
CANDIDATE_DELTA_HIGH = 0.35

NY_TZ = pytz.timezone("America/New_York")

# Conservative expected fill for STO: bid + w*(ask-bid)
MARK_WEIGHT = 0.40

# Which price to use for "estimated credit" + return math
RETURN_PRICE_MODE = "mark"  # "mark" or "mid"

# Optional: print debug lines for these tickers (set [] to disable)
DEBUG_TICKERS = ["NVDA", "AMD"]


# ================== HELPERS ==================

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


def is_market_open():
    now_ny = datetime.now(NY_TZ)

    if now_ny.weekday() >= 5:
        return False, f"Weekend (NY time: {now_ny.strftime('%Y-%m-%d %H:%M:%S')})."

    market_open = dt_time(9, 30)
    market_close = dt_time(16, 0)

    if not (market_open <= now_ny.time() <= market_close):
        return False, f"Outside regular hours (NY time: {now_ny.strftime('%H:%M:%S')})."

    try:
        spy = yf.Ticker("SPY")
        intraday = spy.history(period="1d", interval="5m")
        if intraday.empty:
            return False, "No SPY intraday data for today (holiday or data issue)."
        last_ts = intraday.index[-1].to_pydatetime()
        if last_ts.date() != now_ny.date():
            return False, "Last SPY tick not from today (holiday or stale data)."
    except Exception as exc:
        return False, f"Error checking SPY intraday data: {exc}"

    return True, f"Market open (NY time: {now_ny.strftime('%Y-%m-%d %H:%M:%S')})."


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


def get_live_spot(ticker):
    try:
        fi = yf.Ticker(ticker).fast_info
        lp = fi.get("last_price", None)
        if lp is not None:
            lp = float(lp)
            if lp > 0 and not math.isnan(lp):
                return lp, "fast_info.last_price"
    except Exception:
        pass

    try:
        intraday = yf.Ticker(ticker).history(period="1d", interval="1m")
        if intraday is not None and not intraday.empty:
            px = float(intraday["Close"].iloc[-1])
            if px > 0 and not math.isnan(px):
                return px, "history_1m.close[-1]"
    except Exception:
        pass

    try:
        data = yf.download(ticker, period="5d", interval="1d", progress=False, auto_adjust=False)
        if data is not None and not data.empty:
            px = float(data["Close"].iloc[-1])
            if px > 0 and not math.isnan(px):
                return px, "daily_close_fallback"
    except Exception:
        pass

    return None, "unavailable"


def get_daily_indicators(ticker, hist_days=260):
    data = yf.download(
        ticker,
        period=f"{hist_days}d",
        interval="1d",
        progress=False,
        auto_adjust=False
    )
    if data.empty or len(data) < 60:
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


def bs_put_delta(S, K, T, r, sigma):
    if S <= 0 or K <= 0 or T <= 0 or sigma <= 0:
        return None
    d1 = (math.log(S / K) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    from math import erf
    Nd1 = 0.5 * (1 + erf(d1 / math.sqrt(2)))
    return Nd1 - 1


def get_vix_regime():
    vix_hist = yf.Ticker("^VIX").history(period="5d")
    if vix_hist.empty:
        return None, "UNKNOWN"
    vix = to_float(vix_hist["Close"].iloc[-1])
    if vix < 18:
        regime = "GREEN"
    elif vix <= 24:
        regime = "YELLOW"
    else:
        regime = "RED"
    return vix, regime


def wheel_suitability_score(metrics, spot):
    score = 50.0
    rsi = metrics["rsi"]
    sma50 = metrics["sma50"]
    sma200 = metrics["sma200"]
    macd = metrics["macd_line"]

    if 30 <= rsi <= 60:
        score += 20
    elif rsi < 30:
        score += 10
    else:
        score -= 10

    ref_ma = sma200 if not math.isnan(sma200) else sma50
    score += 15 if spot >= ref_ma else -10
    score += 10 if macd > 0 else -5

    return max(0, min(100, score))


def trend_risk_score(metrics, spot):
    score = 0.0
    ema20 = metrics["ema20"]
    sma50 = metrics["sma50"]
    rsi = metrics["rsi"]
    macd = metrics["macd_line"]

    if spot < ema20:
        score += 15
    if spot < sma50:
        score += 15

    if rsi < 30:
        score += 25
    elif rsi < 40:
        score += 10
    elif rsi > 70:
        score += 5

    if macd < 0:
        score += 15

    return max(0, min(100, score))


def classify_risk_tier(row, macro_regime):
    d = row["delta"]
    dte = row["dte"]
    vol_rank = row["vol_rank"]
    wheel_score = row["wheel_score"]
    trend_score = row["trend_risk"]
    after_tax = row["after_tax_est_%"]

    if after_tax < 5:
        return None

    if macro_regime == "YELLOW":
        macro_factor = 1
    elif macro_regime == "RED":
        macro_factor = 2
    else:
        macro_factor = 0

    core_vol_cap = 70 - 5 * macro_factor
    core_trend_cap = 40 - 5 * macro_factor
    hybrid_trend_cap = 60 - 5 * macro_factor
    aggr_trend_cap = 70 - 5 * macro_factor

    tier = None

    if 0.10 <= d <= 0.15 and 7 <= dte <= 15:
        if vol_rank == vol_rank and vol_rank <= core_vol_cap:
            if trend_score <= core_trend_cap:
                tier = "core"

    if tier is None and 0.15 <= d <= 0.22 and 5 <= dte <= 15:
        if trend_score <= hybrid_trend_cap and after_tax >= 8:
            tier = "hybrid"

    if tier is None and 0.22 <= d <= 0.35 and 3 <= dte <= 10:
        if wheel_score >= 50 and trend_score <= aggr_trend_cap and after_tax >= 10:
            tier = "aggressive"

    return tier


def _scan_candidates(tickers, verbose=False):
    today = date.today()

    vix, regime = get_vix_regime()
    if vix is None:
        regime = "UNKNOWN"

    scans = []
    all_rows = []
    errors = []

    for ticker in tickers:
        spot, spot_src = get_live_spot(ticker)
        if spot is None:
            errors.append({
                "ticker": ticker,
                "stage": "spot",
                "message": f"Live spot unavailable ({spot_src})."
            })
            if verbose:
                print(f"=== Scanning {ticker} ===")
                print("  Could not fetch live spot, skipping.\n")
            continue

        metrics = get_daily_indicators(ticker)
        if metrics is None:
            errors.append({
                "ticker": ticker,
                "stage": "indicators",
                "message": "Not enough daily price history."
            })
            if verbose:
                print(f"=== Scanning {ticker} ===")
                print("  Not enough daily price history for indicators, skipping.\n")
            continue

        wheel_score = wheel_suitability_score(metrics, spot)
        trend_score = trend_risk_score(metrics, spot)

        scans.append({
            "ticker": ticker,
            "spot": round(spot, 2),
            "spot_source": spot_src,
            "rsi": round(metrics["rsi"], 1),
            "macd_line": round(metrics["macd_line"], 3),
            "macd_signal": round(metrics["macd_signal"], 3),
            "ema20": round(metrics["ema20"], 2),
            "sma50": round(metrics["sma50"], 2),
            "sma200": round(metrics["sma200"], 2) if not math.isnan(metrics["sma200"]) else None,
            "vol_rank": round(metrics["vol_rank"], 1) if metrics["vol_rank"] == metrics["vol_rank"] else None,
        })

        if verbose:
            print(f"=== Scanning {ticker} ===")
            print(
                f"  Spot(now): {spot:.2f} (source: {spot_src}) | "
                f"RSI: {metrics['rsi']:.1f}, MACD: {metrics['macd_line']:.2f}/{metrics['macd_signal']:.2f}, "
                f"EMA20: {metrics['ema20']:.2f}, SMA50: {metrics['sma50']:.2f}, "
                f"SMA200: {metrics['sma200']:.2f}, VolRank: {metrics['vol_rank']:.1f}\n"
            )

        tk = yf.Ticker(ticker)
        try:
            expiries = tk.options
        except Exception as exc:
            errors.append({
                "ticker": ticker,
                "stage": "options",
                "message": f"Options fetch failed: {exc}"
            })
            if verbose:
                print(f"  Could not fetch options for {ticker}: {exc}\n")
            continue
        if not expiries:
            errors.append({
                "ticker": ticker,
                "stage": "options",
                "message": "No option expirations returned."
            })
            continue

        added_for_ticker = 0
        for exp_str in expiries:
            try:
                exp_date = datetime.strptime(exp_str, "%Y-%m-%d").date()
            except Exception:
                continue

            dte = (exp_date - today).days
            if dte < MIN_DTE or dte > MAX_DTE:
                continue

            try:
                chain = tk.option_chain(exp_str)
            except Exception:
                continue

            puts = chain.puts
            if puts.empty:
                continue

            for _, row in puts.iterrows():
                strike = float(row["strike"])
                collateral = strike * 100.0
                if collateral > MAX_COLLATERAL:
                    continue

                if strike >= spot:
                    continue

                bid = float(row["bid"])
                ask = float(row["ask"])
                if bid <= 0 or ask <= 0:
                    continue

                mid = (bid + ask) / 2.0
                if mid <= 0:
                    continue

                spread_pct = (ask - bid) / mid
                if spread_pct > MAX_SPREAD_PCT:
                    continue

                oi_val = row.get("openInterest", None)
                if oi_val is None or pd.isna(oi_val):
                    continue
                oi = int(oi_val)
                if oi < MIN_OI:
                    continue

                iv = float(row.get("impliedVolatility", 0.0))
                if iv <= 0:
                    iv = 0.3

                mark = bid + MARK_WEIGHT * (ask - bid)

                est_price = mark if RETURN_PRICE_MODE.lower() == "mark" else mid
                est_label = "mark" if RETURN_PRICE_MODE.lower() == "mark" else "mid"

                prem_collat_est = est_price / strike
                ann_return_est = prem_collat_est * (365.0 / dte)
                after_tax_est = ann_return_est * (1 - TAX_RATE)

                credit_mid_usd = mid * 100.0
                credit_mark_usd = mark * 100.0
                credit_est_usd = est_price * 100.0

                opt_last = row.get("lastPrice", np.nan)
                opt_last = float(opt_last) if not pd.isna(opt_last) else None
                credit_last_usd = (opt_last * 100.0) if opt_last is not None else None

                T_years = dte / 365.0
                r = 0.05
                put_delta = bs_put_delta(spot, strike, T_years, r, iv)
                if put_delta is None:
                    continue
                abs_delta = abs(put_delta)

                if not (CANDIDATE_DELTA_LOW <= abs_delta <= CANDIDATE_DELTA_HIGH):
                    continue

                if ticker in DEBUG_TICKERS and dte <= 12:
                    if abs(strike - spot) / spot <= 0.05:
                        print(
                            f"    DEBUG {ticker} {exp_str} {strike:.1f}P | "
                            f"spot {spot:.2f} | bid {bid:.2f} ask {ask:.2f} "
                            f"mid {mid:.2f} mark {mark:.2f} last {opt_last}"
                        )

                rec = {
                    "ticker": ticker,
                    "expiry": exp_str,
                    "dte": int(dte),
                    "strike": round(strike, 2),
                    "underlying_now": round(spot, 2),
                    "underlying_src": spot_src,
                    "delta": round(abs_delta, 3),
                    "after_tax_est_%": round(after_tax_est * 100.0, 1),
                    "credit_est_usd": round(credit_est_usd, 2),
                    "est_price_type": est_label,
                    "bid": round(bid, 2),
                    "ask": round(ask, 2),
                    "mid": round(mid, 2),
                    "mark": round(mark, 2),
                    "option_last": opt_last,
                    "credit_mid_usd": round(credit_mid_usd, 2),
                    "credit_mark_usd": round(credit_mark_usd, 2),
                    "credit_last_usd": round(credit_last_usd, 2) if credit_last_usd is not None else None,
                    "oi": int(oi),
                    "spread_pct": round(spread_pct, 3),
                    "collateral": int(collateral),
                    "rsi": round(metrics["rsi"], 1),
                    "macd_line": round(metrics["macd_line"], 3),
                    "macd_signal": round(metrics["macd_signal"], 3),
                    "macd_hist": round(metrics["macd_hist"], 3),
                    "ema20": round(metrics["ema20"], 2),
                    "sma50": round(metrics["sma50"], 2),
                    "sma200": round(metrics["sma200"], 2) if not math.isnan(metrics["sma200"]) else None,
                    "rv20": metrics["rv20"],
                    "vol_rank": round(metrics["vol_rank"], 1) if metrics["vol_rank"] == metrics["vol_rank"] else None,
                    "prem_collat_est_%": round(prem_collat_est * 100.0, 2),
                    "wheel_score": round(wheel_score, 1),
                    "trend_risk": round(trend_score, 1),
                }

                all_rows.append(rec)
                added_for_ticker += 1

        if verbose:
            print()
        if added_for_ticker == 0:
            errors.append({
                "ticker": ticker,
                "stage": "filters",
                "message": "No candidates passed filters."
            })

    return scans, all_rows, regime, vix, errors


def run_scan(tickers=None, verbose=False):
    allow_closed = os.getenv("ALLOW_CLOSED_MARKET", "").lower() in {"1", "true", "yes"}
    allow_mock = os.getenv("ALLOW_MOCK_FALLBACK", "").lower() in {"1", "true", "yes"}
    is_open, msg = is_market_open()
    if not is_open and not allow_closed:
        return {
            "status": "closed",
            "message": msg,
            "scans": [],
            "candidates": [],
            "summary": {"total_candidates": 0, "by_tier": {}},
        }

    symbols = tickers or CSP_UNIVERSE
    debug_enabled = os.getenv("DEBUG_SCAN", "").lower() in {"1", "true", "yes"}
    scans, all_rows, regime, vix, errors = _scan_candidates(symbols, verbose=verbose)

    if not all_rows:
        if allow_mock:
            from .mock_scan import run_mock_scan
            return run_mock_scan(symbols, msg)
        response = {
            "status": "success",
            "message": msg,
            "vix": vix,
            "regime": regime,
            "scans": scans,
            "candidates": [],
            "summary": {"total_candidates": 0, "by_tier": {}},
        }
        if debug_enabled:
            response["debug"] = {
                "errors": errors,
                "scanned": len(scans),
                "candidates_total": 0,
            }
        return response

    df = pd.DataFrame(all_rows)
    df["tier"] = df.apply(lambda r: classify_risk_tier(r, regime), axis=1)
    df = df[df["tier"].notna()].copy()

    if df.empty:
        response = {
            "status": "success",
            "message": msg,
            "vix": vix,
            "regime": regime,
            "scans": scans,
            "candidates": [],
            "summary": {"total_candidates": 0, "by_tier": {}},
        }
        if debug_enabled:
            response["debug"] = {
                "errors": errors,
                "scanned": len(scans),
                "candidates_total": len(all_rows),
            }
        return response

    tier_order = {"core": 0, "hybrid": 1, "aggressive": 2}
    df["tier_rank"] = df["tier"].map(tier_order)
    df = df.sort_values(["tier_rank", "after_tax_est_%"], ascending=[True, False]).reset_index(drop=True)
    df.drop(columns=["tier_rank"], inplace=True)

    candidates = df.to_dict(orient="records")
    by_tier = {"core": 0, "hybrid": 0, "aggressive": 0}
    for row in candidates:
        by_tier[row["tier"]] += 1

    response = {
        "status": "success",
        "message": msg,
        "vix": vix,
        "regime": regime,
        "scans": scans,
        "candidates": candidates,
        "summary": {
            "total_candidates": len(candidates),
            "by_tier": by_tier,
        },
    }
    if debug_enabled:
        response["debug"] = {
            "errors": errors,
            "scanned": len(scans),
            "candidates_total": len(all_rows),
        }
    return response
