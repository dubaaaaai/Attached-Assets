# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Discord Bot — Course Hub Guard

Located at `artifacts/discord-bot/`. A full-featured Discord protection and moderation bot.

### Tech Stack
- **Runtime**: Node.js 24 (built-in `node:sqlite` for persistence)
- **Library**: discord.js v14
- **Data**: SQLite via `node:sqlite` (stored in `artifacts/discord-bot/data.db`)

### Workflow
- **Name**: `Discord Bot: Course Hub Guard`
- **Command**: `pnpm --filter @workspace/discord-bot run start`

### Key Files
- `index.js` — main entry point, event handlers, interaction dispatch
- `deploy-commands.js` — registers `/guard` slash command globally (run once)
- `database.js` — SQLite schema and db instance
- `commands/guard.js` — full slash command definition with all subcommands
- `handlers/` — one file per feature area (raidMode, watchlist, moderation, etc.)
- `utils/embeds.js` — shared embed builders (`#E53935` red theme)
- `utils/logger.js` — mod-logs channel logger + incident recorder

### Secrets Required
- `BOT_TOKEN` — Discord bot token
- `CLIENT_ID` — Discord application ID

### Deploy Slash Commands
```bash
cd artifacts/discord-bot && node deploy-commands.js
```

### Required Discord Channels
- `#welcome` — new member welcome embeds with course info
- `#mod-logs` — all moderation action logs

### Required Bot Permissions
Ban Members, Kick Members, Manage Channels, Manage Roles, Manage Webhooks, View Audit Log, Send Messages, Embed Links (or Administrator)

### Required Privileged Intents (Discord Dev Portal)
- Server Members Intent
- Message Content Intent
