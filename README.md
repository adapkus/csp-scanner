# CSP Scanner

Clean starter for a CSP scanner that runs Python logic and renders results in a polished UI.

## Quick start

```bash
cd csp-scanner
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
cp .env.example .env
python run.py
```

Open `http://localhost:5001`.

## Start script

`scripts/start.sh` will boot the web app (and optionally the Pi feed server) and load settings
from `.env` automatically. This is the recommended way to start everything locally.

```bash
cp .env.example .env
./scripts/start.sh
```

## Data mode

The UI expects live data from the Pi feed cache. If you want to allow scans outside market hours, run:

```bash
ALLOW_CLOSED_MARKET=1 python run.py
```

## API

- `GET /api/health`

## Architecture & data flow

- `frontend/` is static and served by `backend/app.py`.
- The UI calls backend endpoints under `/api/*` for cache reads, scans, and AI review.
- The backend stores cache data in SQLite (`backend/cache.db` by default).
- The backend proxies Pi feed endpoints to avoid browser CORS issues.
- The Pi feed server (`pi_feed_server.py`) ingests scans and can trigger the Pi agent.
- The AI review endpoint calls the Pi LLM server (configurable via `PI_LLM_URL`).

## Notes

- Archived scanner logic lives in `archive/csp_scanner.py` (unused in live Pi flow).

## Major edits log

Add entries here for changes that affect behavior, data flow, or ops.

- 2026-01-23: Added architecture overview and a major edits log section to track system interactions.

## TODO

- Update the Pi scanner to compute `earnings_days_away` and flag earnings inside the option hold window (use DTE instead of a fixed 7-day check).

## Cache env vars

Pi agent:
- `CACHE_CHAIN_URL` (e.g. `http://192.168.1.160:5001/api/cache/upsert_chain`)
- `CACHE_UNDERLYING_URL` (e.g. `http://192.168.1.160:5001/api/cache/upsert_underlying`)
 - `CACHE_TOKEN` (must match backend)

Backend:
- `DB_PATH` (defaults to `backend/cache.db`)
- `AUTH_TOKEN` or `CACHE_TOKEN` (required, used as `Authorization: Bearer ...`)
- `ADMIN_TOKEN` (required, protects scan/AI/PI run endpoints)
- `PI_FEED_TOKEN` (required, protects Pi feed endpoints and is sent by the backend)
- `SEC_USER_AGENT` (required by SEC, e.g. `OptionsBot/1.0 (email@example.com)`)

## AI Review

Run a local LLM review for a trade set:

```bash
python scripts/test_ai_review.py
```

The backend calls the Pi llama server at `http://pi-agent-dap.local:8080/completion`.
