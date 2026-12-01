#!/usr/bin/env bash
# Starts the backend (:8000) and frontend (:5173) together for development.
# First-time setup: see README.md (install dependencies, create backend/.env, create the first admin).
set -e
cd "$(dirname "$0")"
trap 'kill 0 2>/dev/null' EXIT INT TERM

ENVARG=""
[ -f backend/.env ] && ENVARG="--env-file .env"
[ -f backend/.env ] || echo "Note: backend/.env not found. Using a random per-run JWT secret (you will be logged out on every restart). See README."

( cd backend && python3 -m uvicorn app.main:app --reload --port 8000 $ENVARG ) &
( cd frontend && npm run dev ) &
wait
