#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -f frontend/dist/index.html ]; then
  echo 'Build the frontend first with npm ci and npm run build in frontend.' >&2
  exit 1
fi
rice_python=python
if [ -x .venv/bin/python ]; then
  rice_python=.venv/bin/python
fi
echo 'Open http://127.0.0.1:8000'
exec "$rice_python" -m uvicorn backend.local:app --host 127.0.0.1 --port 8000
