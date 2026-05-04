#!/bin/sh
# Production startup — runs Discord bot (background) + API server (foreground)
echo "[Startup] Launching Course Hub Guard Discord bot..."
node --no-warnings artifacts/discord-bot/index.js &

echo "[Startup] Launching API server..."
exec node --enable-source-maps artifacts/api-server/dist/index.mjs
