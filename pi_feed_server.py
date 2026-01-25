from flask import Flask, request, jsonify
from datetime import datetime, timezone
import os
import subprocess
import hmac

app = Flask(__name__)
app.config["TOKEN"] = (
    os.getenv("PI_FEED_TOKEN")
    or os.getenv("AUTH_TOKEN")
    or os.getenv("CACHE_TOKEN")
)

STATE = {
    "last_update_utc": None,
    "device_id": None,
    "payload": None,
}

RUN_LOCAL = os.getenv("PI_RUN_LOCAL", "0").strip() == "1"


def require_token():
    token = app.config.get("TOKEN")
    if not token:
        return jsonify({"ok": False, "error": "auth token not configured"}), 401
    expected = f"Bearer {token}"
    auth = (request.headers.get("Authorization") or "").strip()
    if not hmac.compare_digest(auth, expected):
        return jsonify({"ok": False, "error": "unauthorized"}), 401
    return None


@app.post("/ingest")
def ingest():
    data = request.get_json(force=True, silent=False)

    auth_error = require_token()
    if auth_error:
        return auth_error

    STATE["last_update_utc"] = datetime.now(timezone.utc).isoformat()
    STATE["device_id"] = data.get("device_id")
    STATE["payload"] = data
    return jsonify({"ok": True})


@app.get("/latest")
def latest():
    auth_error = require_token()
    if auth_error:
        return auth_error
    return jsonify(STATE)


@app.post("/run")
def run_now():
    auth_error = require_token()
    if auth_error:
        return auth_error
    # Trigger a Pi scan (local or SSH, depending on config).
    host = os.getenv("PI_SSH_HOST", "192.168.1.174")
    user = os.getenv("PI_SSH_USER", "adapkus")
    cmd = os.getenv(
        "PI_RUN_CMD",
        "/home/adapkus/csp-agent/.venv/bin/python /home/adapkus/csp-agent/csp_scanner_agent.py"
    )

    try:
        if RUN_LOCAL:
            result = subprocess.run(
                ["/bin/bash", "-lc", cmd],
                capture_output=True,
                text=True,
                timeout=120,
                check=True
            )
        else:
            ssh_cmd = [
                "ssh",
                "-o",
                "BatchMode=yes",
                "-o",
                "StrictHostKeyChecking=no",
                "-o",
                "UserKnownHostsFile=/dev/null",
                f"{user}@{host}",
                cmd,
            ]
            result = subprocess.run(
                ssh_cmd,
                capture_output=True,
                text=True,
                timeout=120,
                check=True
            )
        return jsonify({"ok": True, "stdout": result.stdout.strip()})
    except subprocess.CalledProcessError as exc:
        return jsonify({"ok": False, "error": exc.stderr.strip()}), 500
    except subprocess.TimeoutExpired:
        return jsonify({"ok": False, "error": "timeout"}), 504


@app.get("/")
def home():
    return jsonify({
        "ok": True,
        "endpoints": {
            "POST": "/ingest",
            "GET": "/latest",
            "POST": "/run"
        }
    })


if __name__ == "__main__":
    # host=0.0.0.0 makes it reachable from your Pi on the LAN
    debug_mode = os.getenv("FLASK_DEBUG", "0").strip() == "1"
    app.run(host="0.0.0.0", port=5050, debug=debug_mode)
