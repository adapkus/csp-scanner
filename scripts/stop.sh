#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_DIR="$ROOT_DIR/.pids"

stop_pid() {
  local name=$1
  local pid_file="$PID_DIR/$name.pid"
  local port=$2
  if [[ -f "$pid_file" ]]; then
    local pid
    pid=$(cat "$pid_file")
    if kill -0 "$pid" 2>/dev/null; then
      echo "Stopping $name (PID $pid)..."
      kill "$pid"
    else
      echo "$name PID $pid not running."
    fi
    rm -f "$pid_file"
  elif [[ -n "$port" ]]; then
    local pids
    pids=$(lsof -ti TCP:"$port" -sTCP:LISTEN || true)
    if [[ -n "$pids" ]]; then
      echo "Stopping $name on port $port (PID $pids)..."
      kill $pids
    else
      echo "No $name PID file or process on port $port."
    fi
  else
    echo "No $name PID file found."
  fi
}

WEB_PORT=${PORT:-5001}
stop_pid "web" "$WEB_PORT"
stop_pid "pi-feed" "5050"
