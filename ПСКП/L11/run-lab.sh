#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"

if [[ ! -d node_modules ]]; then
  echo "Зависимости не установлены. Выполните: npm install" >&2
  exit 1
fi

usage() {
  echo "Использование: $0 server|01|02|03|04 ИМЯ|05a|05b|05c|06|07 [аргумент]"
}

case "${1:-}" in
  server) exec node server.js ;;
  01) shift; exec node 11-01a.js "${1:-}" ;;
  02) shift; exec node 11-02a.js "${1:-example.txt}" ;;
  03)
    clients=""
    for _ in 1 2 3; do node 11-03a.js & clients+="$! "; done
    trap 'kill $clients 2>/dev/null || true' EXIT INT TERM
    wait
    ;;
  04)
    if [[ -z "${2:-}" ]]; then usage; exit 2; fi
    exec node 11-04a.js "$2"
    ;;
  05a) exec node 11-05a.js ;;
  05b) exec node 11-05b.js ;;
  05c) exec node 11-05c.js ;;
  06)
    clients=""
    for suffix in a b c; do node "11-06${suffix}.js" & clients+="$! "; done
    trap 'kill $clients 2>/dev/null || true' EXIT INT TERM
    wait
    ;;
  07) exec node 11-07a.js ;;
  *) usage; exit 2 ;;
esac
