#!/bin/sh
# Course Hub Guard — bot launcher (runs alongside API server in production)
echo "[Course Hub Guard] Starting Discord bot..."
node --no-warnings artifacts/discord-bot/index.js
