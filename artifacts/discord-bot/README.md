# Course Hub Guard

A Discord protection and moderation bot for the **Course Hub** community, built with Node.js and discord.js v14.

## Features

- **Raid Protection** — Auto-detects 10+ joins/60 sec, locks server, raises verification
- **Watchlist** — Flag known raiders, auto-alert mods with a Ban button on join
- **Lockdown / Unlock** — One-command full server lockdown
- **Quarantine** — Instant ban with logged reason
- **Moderation Tools** — Warnings, notes, history, action logs
- **Audit & Inspect** — Permission scanning, incident tracking, role hierarchy check
- **Webhook Security** — Auto-deletes untrusted webhooks, trusted allowlist
- **Bot Trust List** — Allowlist for trusted bots
- **Backup System** — Snapshot and restore roles/channel permissions
- **Welcome Embeds** — Auto-welcome new members with course info

## Setup

### 1. Create a Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a **New Application** named "Course Hub Guard"
3. Go to **Bot** tab → Enable:
   - **Server Members Intent** (required for join events)
   - **Message Content Intent**
4. Copy your **Bot Token** → add as `BOT_TOKEN` secret
5. Copy your **Application ID** → add as `CLIENT_ID` secret

### 2. Required Bot Permissions

When inviting the bot, grant these permissions (or **Administrator** for full functionality):

| Permission | Purpose |
|---|---|
| Ban Members | Quarantine, watchlist ban |
| Kick Members | Moderation |
| Manage Channels | Lockdown, raid mode |
| Manage Roles | Backup restore |
| Manage Webhooks | Webhook security |
| View Audit Log | Audit scanning |
| Send Messages | Embeds and alerts |
| Embed Links | Rich embeds |
| Read Message History | Channel access |

### 3. Invite the Bot

Generate an invite link with the following URL (replace `YOUR_CLIENT_ID`):

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

Permission `8` = Administrator (recommended for full protection functionality).

### 4. Register Slash Commands

Run the deploy script to register `/guard` globally:

```bash
node deploy-commands.js
```

> Global commands may take **up to 1 hour** to appear in all servers.

### 5. Start the Bot

```bash
node index.js
```

## Required Discord Channels

Create these channels in your server for full functionality:

- `#welcome` — New member welcome embeds
- `#mod-logs` — All moderation action logs

## Commands

| Command | Description |
|---|---|
| `/guard raid-mode on [minutes]` | Enable raid mode (default 30 min) |
| `/guard raid-mode off` | Disable raid mode |
| `/guard raid-mode status` | Check raid mode state |
| `/guard watchlist add [user] [reason]` | Flag a known raider |
| `/guard watchlist remove [user]` | Remove from watchlist |
| `/guard watchlist check [user]` | Check if flagged |
| `/guard lockdown` | Lock all channels |
| `/guard unlock` | Unlock all channels |
| `/guard quarantine [user] [reason]` | Instantly ban a user |
| `/guard mod warn [user] [reason]` | Warn a user |
| `/guard mod history [user]` | View full mod history |
| `/guard mod note [user] [note]` | Add private staff note |
| `/guard mod ban-history [user]` | View ban/kick history |
| `/guard mod action-log [user]` | View all mod actions |
| `/guard audit` | Scan roles for dangerous perms |
| `/guard inspect [user]` | View incidents for a user |
| `/guard incidents` | List last 25 incidents |
| `/guard hierarchy-check` | Validate role hierarchy |
| `/guard webhook list` | List all webhooks |
| `/guard webhook trust [id]` | Trust a webhook |
| `/guard webhook untrust [id]` | Untrust a webhook |
| `/guard trust add [bot]` | Add bot to trusted list |
| `/guard trust list` | View trusted bots |
| `/guard trust remove [bot]` | Remove bot from trusted list |
| `/guard backup create` | Create a server backup |
| `/guard backup list` | List all backups |
| `/guard backup info [id]` | View backup details |
| `/guard backup delete [id]` | Delete a backup |
| `/guard backup restore [id]` | Restore from backup |
| `/guard help` | Show all commands |
| `/guard tour` | Interactive feature walkthrough |

## Data Storage

All data is stored locally in `data.db` (SQLite via better-sqlite3):

- Watchlist entries
- Warnings and notes
- Incidents and mod actions
- Trusted webhooks and bots
- Server backups
- Join log (for raid detection)
