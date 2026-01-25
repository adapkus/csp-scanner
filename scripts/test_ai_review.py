import json
import requests


def main():
    payload = {
        "selected_trade": {
            "ticker": "AAPL",
            "strike": 180,
            "expiry": "2026-02-13",
            "dte": 28,
            "delta": 0.18,
            "after_tax_annualized_return": 12.4,
            "spread_pct": 0.06,
            "trend_risk": 22,
        },
        "alternatives": [
            {
                "ticker": "MSFT",
                "strike": 360,
                "expiry": "2026-02-06",
                "dte": 21,
                "delta": 0.16,
                "after_tax_annualized_return": 10.8,
                "spread_pct": 0.04,
                "trend_risk": 18,
            },
            {
                "ticker": "NVDA",
                "strike": 160,
                "expiry": "2026-01-30",
                "dte": 14,
                "delta": 0.24,
                "after_tax_annualized_return": 14.2,
                "spread_pct": 0.08,
                "trend_risk": 48,
            },
        ],
        "regime": {
            "status": "Market closed — cached data",
        },
    }
    resp = requests.post("http://127.0.0.1:5001/api/ai-review", json=payload, timeout=50)
    print(resp.status_code)
    print(json.dumps(resp.json(), indent=2))


if __name__ == "__main__":
    main()
