import os
from datetime import datetime, timezone
from flask import Flask, jsonify, request, send_from_directory

from .csp_scanner import run_scan


def create_app():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    frontend_dir = os.path.join(root_dir, "frontend")

    app = Flask(__name__, static_folder=frontend_dir, static_url_path="")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()})

    @app.post("/api/csp/scan")
    def csp_scan():
        payload = request.get_json(silent=True) or {}
        tickers = payload.get("tickers") or payload.get("symbols") or payload.get("symbol")
        if isinstance(tickers, str):
            tickers = [tickers]
        if not tickers:
            tickers = ["AAPL", "MSFT", "NVDA", "AMZN", "SPY"]

        result = run_scan([t.strip().upper() for t in tickers if str(t).strip()])
        return jsonify(result)

    @app.get("/")
    def index():
        return send_from_directory(frontend_dir, "index.html")

    @app.get("/<path:filename>")
    def static_files(filename):
        return send_from_directory(frontend_dir, filename)

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5001, debug=True)
