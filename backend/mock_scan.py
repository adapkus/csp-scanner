from datetime import date, timedelta


def _seed_for_ticker(ticker: str) -> int:
    return sum(ord(ch) for ch in ticker)


def _spot_for_ticker(ticker: str) -> float:
    base = 80 + (_seed_for_ticker(ticker) % 220)
    return round(base + (len(ticker) * 1.37), 2)


def _indicator_pack(spot: float, seed: int) -> dict:
    rsi = 35 + (seed % 40) * 0.8
    macd_line = round((seed % 12) * 0.27, 2)
    macd_signal = round(macd_line + 0.05 * ((seed % 5) - 2), 2)
    ema20 = round(spot * (0.98 + (seed % 5) * 0.003), 2)
    sma50 = round(spot * (0.97 + (seed % 7) * 0.004), 2)
    sma200 = round(spot * (0.95 + (seed % 9) * 0.005), 2)
    vol_rank = round(30 + (seed % 60) * 0.8, 1)
    return {
        "rsi": round(rsi, 1),
        "macd_line": macd_line,
        "macd_signal": macd_signal,
        "ema20": ema20,
        "sma50": sma50,
        "sma200": sma200,
        "vol_rank": vol_rank,
    }


def _tier_for(delta: float, dte: int) -> str:
    if 0.10 <= delta <= 0.15 and 7 <= dte <= 15:
        return "core"
    if 0.15 < delta <= 0.22 and 5 <= dte <= 15:
        return "hybrid"
    return "aggressive"


def run_mock_scan(tickers, message):
    today = date.today()
    scans = []
    candidates = []

    for ticker in tickers:
        seed = _seed_for_ticker(ticker)
        spot = _spot_for_ticker(ticker)
        indicators = _indicator_pack(spot, seed)

        scans.append({
            "ticker": ticker,
            "spot": spot,
            "spot_source": "mock",
            **indicators,
        })

        for offset in range(2):
            dte = 7 + offset * 2 + (seed % 3)
            expiry = (today + timedelta(days=dte)).isoformat()
            strike = round(spot * (0.88 - offset * 0.02), 2)
            delta = round(0.12 + offset * 0.05 + (seed % 7) * 0.003, 3)
            mid = round(max(0.35, (spot - strike) * 0.015), 2)
            mark = round(mid * 0.98, 2)
            credit_est = round(mark * 100.0, 2)
            after_tax = round((mark / strike) * (365 / dte) * 0.6 * 100.0, 1)
            oi = 350 + (seed % 900)

            candidates.append({
                "ticker": ticker,
                "tier": _tier_for(delta, dte),
                "expiry": expiry,
                "dte": dte,
                "strike": strike,
                "underlying_now": spot,
                "delta": delta,
                "after_tax_est_%": after_tax,
                "credit_est_usd": credit_est,
                "mid": mid,
                "mark": mark,
                "oi": oi,
            })

    by_tier = {"core": 0, "hybrid": 0, "aggressive": 0}
    for row in candidates:
        by_tier[row["tier"]] += 1

    return {
        "status": "success",
        "message": message,
        "vix": None,
        "regime": "MOCK",
        "scans": scans,
        "candidates": candidates,
        "summary": {
            "total_candidates": len(candidates),
            "by_tier": by_tier,
        },
    }
