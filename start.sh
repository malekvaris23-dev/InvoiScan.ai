#!/bin/bash
# InvoiScan.ai — starts the backend API and the frontend dev server together.
# The frontend (exposed port) proxies /api to the backend via Vite.

set -e

echo "[invoiscan] Installing dependencies..."
npm install

echo "[invoiscan] Starting backend API + frontend dev server..."
npm run dev
