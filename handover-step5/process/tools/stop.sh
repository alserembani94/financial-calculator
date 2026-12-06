#!/bin/bash
# Stops whatever listens on one port: yours. Never pkill -f.
# usage: stop.sh <port>
port=${1:?usage: stop.sh <port>}
pids=$(lsof -t -i ":$port" -sTCP:LISTEN 2>/dev/null || true)
[ -z "$pids" ] && { echo "nothing on $port"; exit 0; }
kill $pids; for _ in $(seq 1 20); do lsof -t -i ":$port" -sTCP:LISTEN >/dev/null 2>&1 || { echo "stopped $port"; exit 0; }; sleep 0.5; done
echo "stop: $port still listening" >&2; exit 1
