#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_DIR="$ROOT_DIR/.pids"
LOG_DIR="$ROOT_DIR/.logs"
ENV_FILE="$ROOT_DIR/.env"

mkdir -p "$PID_DIR" "$LOG_DIR"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

PI_FEED_CMD=${PI_FEED_CMD:-""}
WEB_PORT=${PORT:-5001}
PI_FEED_BASE_URL=${PI_FEED_BASE_URL:-""}
PI_FEED_BASE_URLS=${PI_FEED_BASE_URLS:-""}
PI_FEED_TOKEN=${PI_FEED_TOKEN:-""}
ADMIN_TOKEN=${ADMIN_TOKEN:-""}
CACHE_TOKEN=${CACHE_TOKEN:-""}
PI_FEED_BASE_URLS_DEFAULT="http://pi-agent-dap.tail11109d.ts.net:5050,http://100.107.255.123:5050,http://pi-agent-dap:5050,http://192.168.1.160:5050"

pick_pi_feed_url() {
  local candidates=()
  if [[ -n "$PI_FEED_BASE_URLS" ]]; then
    IFS=',' read -r -a candidates <<< "$PI_FEED_BASE_URLS"
  else
    PI_FEED_BASE_URLS="$PI_FEED_BASE_URLS_DEFAULT"
    IFS=',' read -r -a candidates <<< "$PI_FEED_BASE_URLS"
  fi

  for url in "${candidates[@]}"; do
    if [[ -n "$PI_FEED_TOKEN" ]]; then
      if curl -sS --max-time 2 -H "Authorization: Bearer $PI_FEED_TOKEN" "$url/latest" >/dev/null 2>&1; then
        PI_FEED_BASE_URL="$url"
        return 0
      fi
    elif curl -sS --max-time 2 "$url/latest" >/dev/null 2>&1; then
      PI_FEED_BASE_URL="$url"
      return 0
    fi
  done
  return 1
}

if [[ -z "$PI_FEED_BASE_URL" ]]; then
  if pick_pi_feed_url; then
    echo "Detected Pi feed at $PI_FEED_BASE_URL"
  else
    echo "Pi feed not reachable. Set PI_FEED_BASE_URL or PI_FEED_BASE_URLS to override."
  fi
else
  echo "Using PI_FEED_BASE_URL=$PI_FEED_BASE_URL"
fi

if [[ -n "$PI_FEED_CMD" ]]; then
  echo "Starting local Pi feed server..."
  FLASK_DEBUG=0 PYTHONUNBUFFERED=1 \
    PI_FEED_TOKEN="$PI_FEED_TOKEN" \
    AUTH_TOKEN="${AUTH_TOKEN:-}" \
    CACHE_TOKEN="$CACHE_TOKEN" \
    bash -c "$PI_FEED_CMD" > "$LOG_DIR/pi-feed.log" 2>&1 &
  echo $! > "$PID_DIR/pi-feed.pid"
  echo "Pi feed PID: $(cat "$PID_DIR/pi-feed.pid")"
else
  echo "Pi feed server disabled (Pi posts directly to cache endpoints)."
fi

echo "Starting web app on port $WEB_PORT..."
PORT="$WEB_PORT" \
  PI_FEED_BASE_URL="$PI_FEED_BASE_URL" \
  PI_FEED_BASE_URLS="$PI_FEED_BASE_URLS" \
  PI_FEED_TOKEN="$PI_FEED_TOKEN" \
  ADMIN_TOKEN="$ADMIN_TOKEN" \
  CACHE_TOKEN="$CACHE_TOKEN" \
  AUTH_TOKEN="${AUTH_TOKEN:-}" \
  "$ROOT_DIR/venv/bin/python" "$ROOT_DIR/run.py" > "$LOG_DIR/web.log" 2>&1 &

echo $! > "$PID_DIR/web.pid"

echo "Web PID: $(cat "$PID_DIR/web.pid")"
echo "Logs: $LOG_DIR"
echo "Open: http://localhost:$WEB_PORT"
echo "Health: http://localhost:$WEB_PORT/api/health"
echo "Cache: http://localhost:$WEB_PORT/api/cache/status"
