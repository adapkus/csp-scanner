import os
import json
import sqlite3
import uuid
import time
import hmac
import base64
from datetime import datetime, timezone
from flask import Flask, jsonify, request, send_from_directory, g, make_response
import requests

from .services.context_builder import build_context_packet, fetch_news_for_tickers


# SQLite cache (optional).
DB_PATH = (
    os.environ.get("DB_PATH")
    or os.environ.get("CSP_DB_PATH")
    or os.path.join(os.path.dirname(__file__), "cache.db")
)

# In-memory scan job state for Pi polling.
SCAN_JOBS = {}
SCAN_QUEUE = []
LATEST_SCAN = {
    "last_update_utc": None,
    "device_id": None,
    "payload": None,
}
AI_REVIEW_CACHE = {}


def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH, check_same_thread=False)
        g.db.row_factory = sqlite3.Row
    return g.db


def init_db():
    conn = db()
    conn.executescript("""
    PRAGMA journal_mode=WAL;

    CREATE TABLE IF NOT EXISTS underlying_snapshots (
      ticker TEXT PRIMARY KEY,
      ts_utc TEXT,
      spot REAL,
      spot_src TEXT,
      spot_is_stale INTEGER,
      rsi REAL,
      macd_line REAL,
      macd_signal REAL,
      ema20 REAL,
      sma50 REAL,
      sma200 REAL,
      rv20 REAL,
      vol_rank REAL,
      device_id TEXT
    );

    CREATE TABLE IF NOT EXISTS option_puts (
      ticker TEXT NOT NULL,
      expiry TEXT NOT NULL,
      ts_utc TEXT NOT NULL,
      spot REAL,
      strike REAL NOT NULL,
      bid REAL,
      ask REAL,
      oi INTEGER,
      iv REAL,
      last_price REAL,
      spread_pct REAL,
      device_id TEXT,
      PRIMARY KEY (ticker, expiry, strike)
    );

    CREATE INDEX IF NOT EXISTS idx_option_puts_lookup
      ON option_puts (ticker, expiry, strike);

    CREATE INDEX IF NOT EXISTS idx_option_puts_ticker
      ON option_puts (ticker, expiry);

    CREATE TABLE IF NOT EXISTS underlying (
      ticker TEXT PRIMARY KEY,
      spot REAL,
      spot_src TEXT,
      rsi REAL,
      macd_line REAL,
      macd_signal REAL,
      ema20 REAL,
      sma50 REAL,
      sma200 REAL,
      rv20 REAL,
      vol_rank REAL,
      ts_utc TEXT
    );

    CREATE TABLE IF NOT EXISTS puts (
      ticker TEXT NOT NULL,
      expiry TEXT NOT NULL,
      strike REAL NOT NULL,
      bid REAL,
      ask REAL,
      iv REAL,
      oi INTEGER,
      last_price REAL,
      ts_utc TEXT NOT NULL,
      PRIMARY KEY (ticker, expiry, strike, ts_utc)
    );

    CREATE INDEX IF NOT EXISTS idx_puts_lookup
      ON puts (ticker, expiry, strike);

    CREATE INDEX IF NOT EXISTS idx_puts_latest
      ON puts (ticker, expiry, ts_utc);

    CREATE TABLE IF NOT EXISTS latest_scan (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      last_update_utc TEXT,
      device_id TEXT,
      payload_json TEXT
    );
    """)
    conn.commit()


def load_latest_scan():
    row = db().execute(
        "SELECT last_update_utc, device_id, payload_json FROM latest_scan WHERE id = 1"
    ).fetchone()
    if not row or not row["payload_json"]:
        return None
    return {
        "last_update_utc": row["last_update_utc"],
        "device_id": row["device_id"],
        "payload": json.loads(row["payload_json"]),
    }


def save_latest_scan():
    payload_json = json.dumps(LATEST_SCAN["payload"]) if LATEST_SCAN["payload"] else None
    db().execute(
        """
        INSERT INTO latest_scan (id, last_update_utc, device_id, payload_json)
        VALUES (1, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          last_update_utc = excluded.last_update_utc,
          device_id = excluded.device_id,
          payload_json = excluded.payload_json
        """,
        (LATEST_SCAN["last_update_utc"], LATEST_SCAN["device_id"], payload_json),
    )
    db().commit()


def get_pi_feed_base_urls():
    base_url = os.getenv("PI_FEED_BASE_URL", "").strip()
    base_urls = [base_url] if base_url else []
    extra_urls = os.getenv("PI_FEED_BASE_URLS", "").strip()
    if extra_urls:
        base_urls.extend([url.strip() for url in extra_urls.split(",") if url.strip()])
    if not base_urls:
        base_urls = [
            "http://pi-agent-dap.tail11109d.ts.net:5050",
            "http://100.107.255.123:5050",
            "http://pi-agent-dap:5050",
            "http://192.168.1.160:5050",
        ]
    seen = set()
    unique_urls = []
    for url in base_urls:
        if url in seen:
            continue
        seen.add(url)
        unique_urls.append(url)
    return unique_urls


def request_pi_feed(method, path, timeout):
    last_exc = None
    headers = get_pi_feed_headers()
    for base_url in get_pi_feed_base_urls():
        try:
            resp = requests.request(
                method,
                f"{base_url}{path}",
                timeout=timeout,
                headers=headers,
            )
            resp.raise_for_status()
            return resp
        except requests.RequestException as exc:
            last_exc = exc
    raise last_exc


def get_pi_feed_headers():
    token = os.environ.get("PI_FEED_TOKEN") or os.environ.get("AUTH_TOKEN")
    if not token:
        return {}
    return {"Authorization": f"Bearer {token}"}


def auth_matches(token):
    expected = f"Bearer {token}"
    auth = (request.headers.get("Authorization") or "").strip()
    return hmac.compare_digest(auth, expected)


def require_cache_token():
    token = os.environ.get("CACHE_TOKEN") or os.environ.get("AUTH_TOKEN") or os.environ.get("POST_TOKEN")
    if not token:
        return jsonify({"ok": False, "error": "auth token not configured"}), 401
    if not auth_matches(token):
        return jsonify({"ok": False, "error": "unauthorized"}), 401
    return None


def require_admin_token():
    token = os.environ.get("ADMIN_TOKEN") or os.environ.get("AUTH_TOKEN")
    if not token:
        return jsonify({"ok": False, "error": "auth token not configured"}), 401
    if not auth_matches(token):
        return jsonify({"ok": False, "error": "unauthorized"}), 401
    return None


def require_admin_page_token():
    token = os.environ.get("ADMIN_TOKEN") or os.environ.get("AUTH_TOKEN")
    if not token:
        return make_response("auth token not configured", 401)
    auth = (request.headers.get("Authorization") or "").strip()
    if auth.startswith("Basic "):
        try:
            decoded = base64.b64decode(auth[6:]).decode("utf-8")
        except (ValueError, UnicodeDecodeError):
            decoded = ""
        if ":" in decoded:
            _, password = decoded.split(":", 1)
            if hmac.compare_digest(password, token):
                return None
    if auth_matches(token):
        return None
    response = make_response("unauthorized", 401)
    response.headers["WWW-Authenticate"] = 'Basic realm="Admin", charset="UTF-8"'
    return response


def get_ai_cache_key(payload):
    return json.dumps(payload, sort_keys=True, separators=(",", ":"))


def normalize_ai_text(resp):
    try:
        data = resp.json()
    except ValueError:
        return resp.text.strip()
    if isinstance(data, dict):
        if "content" in data:
            return str(data["content"]).strip()
        if "text" in data:
            return str(data["text"]).strip()
        if "choices" in data and data["choices"]:
            choice = data["choices"][0]
            if isinstance(choice, dict) and "text" in choice:
                return str(choice["text"]).strip()
    return resp.text.strip()


def compact_trade(trade):
    if not trade:
        return None
    keep = [
        "ticker", "strike", "expiry", "dte", "delta",
        "after_tax_annualized_return", "after_tax_est_%", "after_tax_user",
        "spread_pct", "trend_risk", "oi", "iv", "mid", "mark",
    ]
    compact = {key: trade.get(key) for key in keep if key in trade}
    return compact


def compact_context(context_packet, max_items=3):
    news = {}
    for ticker, items in (context_packet.get("news") or {}).items():
        news[ticker] = [
            {
                "title": item.get("title"),
                "published": item.get("published"),
                "source": item.get("source"),
            }
            for item in items[:max_items]
        ]
    filings = {}
    for ticker, items in (context_packet.get("filings") or {}).items():
        filings[ticker] = [
            {
                "form": item.get("form"),
                "filing_date": item.get("filing_date"),
                "description": item.get("description"),
            }
            for item in items[:max_items]
        ]
    return {
        "news": news,
        "filings": filings,
        "macro_within_48h": context_packet.get("macro_within_48h"),
        "macro_events_next": context_packet.get("macro_events_next"),
        "regime": context_packet.get("regime"),
    }


def minimal_context(context_packet):
    return {
        "news": {},
        "filings": {},
        "macro_within_48h": context_packet.get("macro_within_48h"),
        "macro_events_next": context_packet.get("macro_events_next"),
        "regime": context_packet.get("regime"),
    }


def create_app():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    frontend_dir = os.path.join(root_dir, "frontend")

    app = Flask(__name__, static_folder=frontend_dir, static_url_path="")

    @app.after_request
    def add_security_headers(response):
        csp = (
            "default-src 'self'; "
            "script-src 'self' https://cdn.jsdelivr.net https://esm.sh; "
            "style-src 'self' https://fonts.googleapis.com; "
            "style-src-attr 'unsafe-inline'; "
            "font-src https://fonts.gstatic.com; "
            "img-src 'self' data:; "
            "connect-src 'self'; "
            "base-uri 'self'; "
            "frame-ancestors 'none'; "
            "form-action 'self'"
        )
        response.headers.setdefault("Content-Security-Policy", csp)
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        return response

    @app.teardown_appcontext
    def close_db(exc):
        conn = g.pop("db", None)
        if conn:
            conn.close()

    with app.app_context():
        init_db()

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()})

    @app.get("/admin")
    def admin_view():
        auth_error = require_admin_page_token()
        if auth_error:
            return auth_error
        return send_from_directory(frontend_dir, "admin.html")

    @app.get("/api/pi-latest")
    def pi_latest():
        # Proxy Pi feed server to avoid browser CORS issues.
        if LATEST_SCAN["payload"] is not None:
            return jsonify(LATEST_SCAN)
        cached = load_latest_scan()
        if cached:
            LATEST_SCAN.update(cached)
            return jsonify(LATEST_SCAN)
        try:
            resp = request_pi_feed("GET", "/latest", timeout=5)
        except requests.RequestException as exc:
            return jsonify({"error": str(exc)}), 502
        return jsonify(resp.json())

    @app.post("/api/pi-run")
    def pi_run():
        # Proxy Pi feed run trigger to avoid browser CORS issues.
        auth_error = require_admin_token()
        if auth_error:
            return auth_error
        timeout = int(os.getenv("PI_RUN_TIMEOUT", "180"))
        try:
            resp = request_pi_feed("POST", "/run", timeout=timeout)
        except requests.RequestException as exc:
            return jsonify({"error": str(exc)}), 502
        return jsonify(resp.json())

    @app.post("/api/scan/request")
    def scan_request():
        auth_error = require_admin_token()
        if auth_error:
            return auth_error
        payload = request.get_json(silent=True) or {}
        tickers = payload.get("tickers") or []
        mode = payload.get("mode") or "strict"
        job_id = uuid.uuid4().hex[:12]
        SCAN_JOBS[job_id] = {
            "status": "queued",
            "tickers": tickers,
            "mode": mode,
            "device_id": None,
            "error": None,
            "payload": None,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        SCAN_QUEUE.append(job_id)
        return jsonify({"job_id": job_id})

    @app.get("/api/scan/next")
    def scan_next():
        auth_error = require_admin_token()
        if auth_error:
            return auth_error
        device_id = request.args.get("device_id") or "unknown"
        while SCAN_QUEUE:
            job_id = SCAN_QUEUE.pop(0)
            job = SCAN_JOBS.get(job_id)
            if job and job["status"] == "queued":
                job["status"] = "running"
                job["device_id"] = device_id
                job["updated_at"] = datetime.now(timezone.utc).isoformat()
                return jsonify({
                    "has_job": True,
                    "job": {
                        "job_id": job_id,
                        "tickers": job["tickers"],
                        "mode": job["mode"],
                    },
                })
        return jsonify({"has_job": False})

    @app.post("/api/scan/complete")
    def scan_complete():
        auth_error = require_admin_token()
        if auth_error:
            return auth_error
        payload = request.get_json(silent=True) or {}
        job_id = payload.get("job_id")
        ok = bool(payload.get("ok"))
        job = SCAN_JOBS.get(job_id)
        if not job:
            return jsonify({"ok": False, "error": "unknown job"}), 404
        job["status"] = "complete" if ok else "failed"
        job["error"] = payload.get("error")
        job["payload"] = payload.get("payload")
        job["updated_at"] = datetime.now(timezone.utc).isoformat()
        if ok and job["payload"] is not None:
            LATEST_SCAN["last_update_utc"] = job["updated_at"]
            LATEST_SCAN["payload"] = job["payload"]
            LATEST_SCAN["device_id"] = job["payload"].get("device_id")
            save_latest_scan()
        return jsonify({"ok": True})

    @app.post("/api/cache/upsert_underlying")
    def cache_upsert_underlying():
        auth_error = require_cache_token()
        if auth_error:
            return auth_error
        payload = request.get_json(silent=True) or {}
        ticker = payload.get("ticker")
        if not ticker:
            return jsonify({"ok": False, "error": "missing ticker"}), 400
        conn = db()
        conn.execute(
            """
            INSERT INTO underlying_snapshots (
              ticker, ts_utc, spot, spot_src, spot_is_stale, rsi, macd_line,
              macd_signal, ema20, sma50, sma200, rv20, vol_rank, device_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(ticker) DO UPDATE SET
              ts_utc = excluded.ts_utc,
              spot = excluded.spot,
              spot_src = excluded.spot_src,
              spot_is_stale = excluded.spot_is_stale,
              rsi = excluded.rsi,
              macd_line = excluded.macd_line,
              macd_signal = excluded.macd_signal,
              ema20 = excluded.ema20,
              sma50 = excluded.sma50,
              sma200 = excluded.sma200,
              rv20 = excluded.rv20,
              vol_rank = excluded.vol_rank,
              device_id = excluded.device_id
            """,
            (
                ticker,
                payload.get("ts_utc"),
                payload.get("spot"),
                payload.get("spot_src"),
                int(bool(payload.get("spot_is_stale"))) if payload.get("spot_is_stale") is not None else None,
                payload.get("rsi"),
                payload.get("macd_line"),
                payload.get("macd_signal"),
                payload.get("ema20"),
                payload.get("sma50"),
                payload.get("sma200"),
                payload.get("rv20"),
                payload.get("vol_rank"),
                payload.get("device_id"),
            ),
        )
        conn.commit()
        return jsonify({"ok": True})

    @app.post("/api/cache/upsert_chain")
    def cache_upsert_chain():
        auth_error = require_cache_token()
        if auth_error:
            return auth_error
        payload = request.get_json(silent=True) or {}
        ticker = payload.get("ticker")
        expiry = payload.get("expiry")
        puts = payload.get("puts") or []
        if not ticker or not expiry:
            return jsonify({"ok": False, "error": "missing ticker or expiry"}), 400
        conn = db()
        conn.execute(
            "DELETE FROM option_puts WHERE ticker = ? AND expiry = ?",
            (ticker, expiry),
        )
        rows = []
        for put in puts:
            bid = put.get("bid")
            ask = put.get("ask")
            spread_pct = put.get("spread_pct")
            if spread_pct is None and bid is not None and ask is not None:
                mid = (bid + ask) / 2.0
                if mid:
                    spread_pct = (ask - bid) / mid
            rows.append((
                ticker,
                expiry,
                payload.get("ts_utc"),
                payload.get("spot"),
                put.get("strike"),
                bid,
                ask,
                put.get("oi"),
                put.get("iv"),
                put.get("last_price"),
                spread_pct,
                payload.get("device_id"),
            ))
        if rows:
            conn.executemany(
                """
                INSERT INTO option_puts (
                  ticker, expiry, ts_utc, spot, strike, bid, ask, oi, iv,
                  last_price, spread_pct, device_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                rows,
            )
        conn.commit()
        return jsonify({"ok": True, "rows_upserted": len(rows)})

    @app.get("/api/cache/status")
    def cache_status():
        conn = db()
        tickers = [
            row["ticker"]
            for row in conn.execute(
                "SELECT DISTINCT ticker FROM option_puts ORDER BY ticker"
            ).fetchall()
        ]
        chains_count = conn.execute(
            "SELECT COUNT(DISTINCT ticker || '|' || expiry) AS count FROM option_puts"
        ).fetchone()["count"]
        last_update_by_ticker = {
            row["ticker"]: row["last_ts"]
            for row in conn.execute(
                "SELECT ticker, MAX(ts_utc) AS last_ts FROM option_puts GROUP BY ticker"
            ).fetchall()
        }
        stale_by_ticker = {
            row["ticker"]: bool(row["spot_is_stale"])
            for row in conn.execute(
                "SELECT ticker, spot_is_stale FROM underlying_snapshots"
            ).fetchall()
        }
        last_update_utc = None
        if last_update_by_ticker:
            last_update_utc = max(last_update_by_ticker.values())
        return jsonify({
            "ok": True,
            "tickers_cached": tickers,
            "chains_cached_count": chains_count or 0,
            "last_update_utc": last_update_utc,
            "last_update_by_ticker": last_update_by_ticker,
            "stale_by_ticker": stale_by_ticker,
        })

    @app.get("/api/options/universe")
    def options_universe():
        conn = db()
        tickers = [
            row["ticker"]
            for row in conn.execute(
                "SELECT DISTINCT ticker FROM option_puts ORDER BY ticker"
            ).fetchall()
        ]
        return jsonify({"ok": True, "tickers": tickers})

    @app.get("/api/options/chain")
    def options_chain():
        ticker = (request.args.get("ticker") or "").strip().upper()
        if not ticker:
            return jsonify({"ok": False, "error": "missing ticker"}), 400
        try:
            dte_min = int(request.args.get("dte_min", 0))
            dte_max = int(request.args.get("dte_max", 60))
        except ValueError:
            return jsonify({"ok": False, "error": "invalid dte range"}), 400

        conn = db()
        underlying = conn.execute(
            """
            SELECT ticker, ts_utc, spot, spot_src, spot_is_stale, rsi, macd_line,
                   macd_signal, ema20, sma50, sma200, rv20, vol_rank, device_id
            FROM underlying_snapshots
            WHERE ticker = ?
            """,
            (ticker,),
        ).fetchone()
        underlying_dict = dict(underlying) if underlying else None

        rows = conn.execute(
            """
            SELECT ticker, expiry, ts_utc, spot, strike, bid, ask, oi, iv, last_price, spread_pct
            FROM option_puts
            WHERE ticker = ?
            ORDER BY expiry, strike
            """,
            (ticker,),
        ).fetchall()

        expiries_map = {}
        today = datetime.now(timezone.utc).date()
        for row in rows:
            expiry = row["expiry"]
            try:
                expiry_date = datetime.strptime(expiry, "%Y-%m-%d").date()
                dte = (expiry_date - today).days
            except ValueError:
                continue
            if dte < dte_min or dte > dte_max:
                continue
            if expiry not in expiries_map:
                expiries_map[expiry] = {
                    "expiry": expiry,
                    "dte": dte,
                    "spot": row["spot"],
                    "ts_utc": row["ts_utc"],
                    "puts": [],
                }
            expiries_map[expiry]["puts"].append({
                "strike": row["strike"],
                "bid": row["bid"],
                "ask": row["ask"],
                "oi": row["oi"],
                "iv": row["iv"],
                "last_price": row["last_price"],
                "spread_pct": row["spread_pct"],
            })

        expiries = list(expiries_map.values())
        expiries.sort(key=lambda item: item["expiry"])

        return jsonify({
            "ok": True,
            "ticker": ticker,
            "underlying": underlying_dict,
            "expiries": expiries,
        })

    @app.get("/api/news")
    def news():
        ticker = (request.args.get("ticker") or "").strip().upper()
        if not ticker:
            return jsonify({"ok": False, "error": "missing ticker"}), 400
        try:
            news = fetch_news_for_tickers([ticker]).get(ticker, [])
        except Exception as exc:
            return jsonify({"ok": False, "error": str(exc)}), 502
        trimmed = [
            {
                "title": item.get("title"),
                "published": item.get("published"),
            }
            for item in news[:5]
        ]
        return jsonify({"ok": True, "ticker": ticker, "headlines": trimmed})

    @app.post("/api/ai-review")
    def ai_review():
        auth_error = require_admin_token()
        if auth_error:
            return auth_error
        payload = request.get_json(silent=True) or {}
        selected_trade = payload.get("selected_trade")
        alternatives = payload.get("alternatives") or []
        regime = payload.get("regime") or {}

        request_payload = {
            "selected_trade": selected_trade,
            "alternatives": alternatives[:4],
        }
        cache_key = get_ai_cache_key(request_payload)
        cached = AI_REVIEW_CACHE.get(cache_key)
        now = time.time()
        if cached and cached.get("status") == "ok" and (now - cached["ts"]) < 1800:
            return jsonify({
                "decision": cached["text"],
                "status": "ok",
                "cache_hit": True,
            })

        tickers = []
        for trade in [selected_trade] + alternatives[:4]:
            if not trade:
                continue
            ticker = trade.get("ticker")
            if ticker and ticker not in tickers:
                tickers.append(ticker)
            if len(tickers) >= 2:
                break

        context_packet = build_context_packet(tickers, regime=regime)
        context_packet = compact_context(context_packet, max_items=2)

        selected_compact = compact_trade(selected_trade)
        alternatives_compact = [compact_trade(t) for t in alternatives[:4] if t]

        prompt = (
            "CSP Redeployment Decision — Professional Options Trader Mode\n\n"
            "Rules\n"
            "- You may ONLY choose from the trades provided below\n"
            "- If you recommend NO TRADE, cite at least 2 specific failing metrics from the trade objects "
            "(e.g., after_tax_return, delta, dte, spread_pct, trend_risk, earnings_days_away, "
            "macro_within_48h)\n"
            "- If you recommend a trade, you must cite exact metrics: "
            "after_tax_annualized_return, delta, DTE, spread_pct, trend_risk\n"
            "- Backup trade must be a different ticker if at least 2 tickers are available\n\n"
            "Selected Trade\n"
            f"{json.dumps(selected_compact, ensure_ascii=True)}\n\n"
            "Alternative Trades\n"
            f"{json.dumps(alternatives_compact, ensure_ascii=True)}\n\n"
            "Context Packet\n"
            f"{json.dumps(context_packet, ensure_ascii=True)}\n\n"
            "Output format\n"
            "1. Best Trade — ticker, strike, expiry, DTE, delta, after-tax annualized return, 3 bullets why\n"
            "2. Backup Trade — different risk level and different ticker if possible\n"
            "3. Risk Summary — major risks\n"
            "4. Execution Notes — spreads, enter now vs tomorrow\n"
            "5. If NO TRADE — explain why waiting is best\n"
        )

        if len(prompt) > 6000:
            context_packet["filings"] = {}
            prompt = (
                prompt.split("Context Packet\n")[0]
                + "Context Packet\n"
                + f"{json.dumps(context_packet, ensure_ascii=True)}\n\n"
                + "Output format\n"
                + "1. Best Trade — ticker, strike, expiry, DTE, delta, after-tax annualized return, 3 bullets why\n"
                + "2. Backup Trade — different risk level and different ticker if possible\n"
                + "3. Risk Summary — major risks\n"
                + "4. Execution Notes — spreads, enter now vs tomorrow\n"
                + "5. If NO TRADE — explain why waiting is best\n"
            )
        if len(prompt) > 6000:
            context_packet["news"] = {}
            prompt = (
                prompt.split("Context Packet\n")[0]
                + "Context Packet\n"
                + f"{json.dumps(context_packet, ensure_ascii=True)}\n\n"
                + "Output format\n"
                + "1. Best Trade — ticker, strike, expiry, DTE, delta, after-tax annualized return, 3 bullets why\n"
                + "2. Backup Trade — different risk level and different ticker if possible\n"
                + "3. Risk Summary — major risks\n"
                + "4. Execution Notes — spreads, enter now vs tomorrow\n"
                + "5. If NO TRADE — explain why waiting is best\n"
            )

        llm_url = os.environ.get("PI_LLM_URL") or "http://pi-agent-dap.local:8080/completion"

        def call_llm(prompt_text, n_predict, timeout_sec):
            resp = requests.post(
                llm_url,
                json={"prompt": prompt_text, "temperature": 0.2, "n_predict": n_predict},
                timeout=timeout_sec,
            )
            if resp.status_code >= 400:
                raise requests.HTTPError(f"{resp.status_code} error", response=resp)
            return normalize_ai_text(resp)

        status = "ok"
        error_code = None
        error_detail = None
        try:
            text = call_llm(prompt, n_predict=80, timeout_sec=35)
        except requests.Timeout:
            try:
                trimmed_context = minimal_context(context_packet)
                retry_prompt = (
                    prompt.split("Context Packet\n")[0]
                    + "Context Packet\n"
                    + f"{json.dumps(trimmed_context, ensure_ascii=True)}\n\n"
                    + "Output format\n"
                    + "1. Best Trade — ticker, strike, expiry, DTE, delta, after-tax annualized return, 3 bullets why\n"
                    + "2. Backup Trade — different risk level and different ticker if possible\n"
                    + "3. Risk Summary — major risks\n"
                    + "4. Execution Notes — spreads, enter now vs tomorrow\n"
                    + "5. If NO TRADE — explain why waiting is best\n"
                )
                text = call_llm(retry_prompt, n_predict=80, timeout_sec=25)
            except Exception:
                text = "NO TRADE — AI review unavailable (timeout/error)"
                status = "error"
                error_code = "timeout"
        except requests.HTTPError as exc:
            detail = exc.response.text[:1000] if exc.response is not None else str(exc)
            if "exceeds the available context size" in detail:
                try:
                    trimmed_context = minimal_context(context_packet)
                    retry_prompt = (
                        prompt.split("Context Packet\n")[0]
                        + "Context Packet\n"
                        + f"{json.dumps(trimmed_context, ensure_ascii=True)}\n\n"
                        + "Output format\n"
                        + "1. Best Trade — ticker, strike, expiry, DTE, delta, after-tax annualized return, 3 bullets why\n"
                        + "2. Backup Trade — different risk level and different ticker if possible\n"
                        + "3. Risk Summary — major risks\n"
                        + "4. Execution Notes — spreads, enter now vs tomorrow\n"
                        + "5. If NO TRADE — explain why waiting is best\n"
                    )
                    text = call_llm(retry_prompt, n_predict=80, timeout_sec=25)
                except Exception:
                    text = "NO TRADE — AI review unavailable (timeout/error)"
                    status = "error"
                    error_code = "bad_response"
                    error_detail = detail
            else:
                text = "NO TRADE — AI review unavailable (timeout/error)"
                status = "error"
                error_code = "bad_response"
                error_detail = detail
        except Exception as exc:
            text = "NO TRADE — AI review unavailable (timeout/error)"
            status = "error"
            error_code = "request_failed"
            error_detail = str(exc)

        if status == "ok":
            AI_REVIEW_CACHE[cache_key] = {
                "ts": now,
                "text": text,
                "status": "ok",
            }
        return jsonify({
            "decision": text,
            "status": status,
            "error_code": error_code,
            "error_detail": error_detail,
            "cache_hit": False,
        })

    @app.get("/api/scan/status/<job_id>")
    def scan_status(job_id):
        job = SCAN_JOBS.get(job_id)
        if not job:
            return jsonify({"error": "unknown job"}), 404
        return jsonify({
            "status": job["status"],
            "error": job["error"],
            "payload": job["payload"] if job["status"] == "complete" else None,
            "updated_at": job["updated_at"],
        })

    @app.get("/")
    def index():
        return send_from_directory(frontend_dir, "index.html")

    @app.get("/<path:filename>")
    def static_files(filename):
        return send_from_directory(frontend_dir, filename)

    return app


if __name__ == "__main__":
    app = create_app()
    debug_mode = os.getenv("FLASK_DEBUG", "0").strip() == "1"
    app.run(host="0.0.0.0", port=5001, debug=debug_mode)
