require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  ChannelType,
  EmbedBuilder
} = require('discord.js');

const db = require('./database');
const { BRAND_COLOR, BRAND_NAME } = require('./utils/embeds');
const { getModLogsChannel, recordIncident } = require('./utils/logger');

const { handleRaidMode, checkAutoRaid } = require('./handlers/raidMode');
const { handleWatchlist, checkWatchlistOnJoin } = require('./handlers/watchlist');
const { handleMod } = require('./handlers/moderation');
const { handleLockdown } = require('./handlers/lockdown');
const { handleQuarantine, handleBanButton } = require('./handlers/quarantine');
const { handleAudit, handleInspect, handleIncidents, handleHierarchyCheck } = require('./handlers/audit');
const { handleWebhook, handleWebhookUpdate } = require('./handlers/webhook');
const { handleTrust } = require('./handlers/trust');
const { handleBackup } = require('./handlers/backup');
const { handleHelp, handleTour } = require('./handlers/help');
const { handleAskMessage } = require('./handlers/ask');

// ── Client setup ─────────────────────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel, Partials.Message]
});

// ── Ready ─────────────────────────────────────────────────────────────────────
client.once('ready', () => {
  console.log(`[Course Hub Guard] Logged in as ${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: 'Course Hub | /guard help' }],
    status: 'dnd'
  });

  // Resume any active raid mode timers
  const raidRow = db.prepare('SELECT * FROM raid_mode WHERE id=1').get();
  if (raidRow?.active && raidRow.activated_at && raidRow.duration_minutes) {
    const elapsed = Date.now() - raidRow.activated_at;
    const remaining = (raidRow.duration_minutes * 60_000) - elapsed;
    if (remaining > 0) {
      const { disableRaidMode } = require('./handlers/raidMode');
      setTimeout(async () => {
        for (const [, guild] of client.guilds.cache) {
          await disableRaidMode(guild, null);
        }
      }, remaining);
    }
  }
});

// ── New member join ───────────────────────────────────────────────────────────
client.on('guildMemberAdd', async (member) => {
  const { guild, user } = member;

  // 1. Raid detection
  await checkAutoRaid(member);

  // 2. Watchlist check
  await checkWatchlistOnJoin(member);

  // 3. Welcome embed in #welcome
  const welcomeChannel = guild.channels.cache.find(
    c => c.name === 'welcome' && c.type === ChannelType.GuildText
  );
  if (welcomeChannel) {
    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Welcome to Course Hub!`)
      .setDescription(`Hey ${user}, welcome to **Course Hub**! We're glad to have you here.`)
      .setThumbnail(user.displayAvatarURL({ dynamic: true }))
      .addFields(
        {
          name: 'GFX Design Course — $400',
          value: 'Master professional graphic design from scratch. Perfect for beginners and creatives.'
        },
        {
          name: 'Bot Development Course — $1,000',
          value: 'Build powerful Discord bots with Node.js and discord.js v14. Full source code included.'
        },
        {
          name: 'Purchase a Course',
          value: 'Open a ticket or DM a staff member to get started today!'
        }
      )
      .setFooter({ text: `${BRAND_NAME} • Course Hub Community` })
      .setTimestamp();

    await welcomeChannel.send({ content: `Welcome, ${user}!`, embeds: [embed] }).catch(() => {});
  }
});

// ── Prefix command: -ask ──────────────────────────────────────────────────────
client.on('messageCreate', async (message) => {
  await handleAskMessage(message);
});

// ── Webhook security ──────────────────────────────────────────────────────────
client.on('webhookUpdate', async (channel) => {
  await handleWebhookUpdate(channel);
});

// ── Interaction handler ───────────────────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {
  // ── Button: ban watchlisted user ───────────────────────────────────────────
  if (interaction.isButton()) {
    if (interaction.customId.startsWith('ban_watchlist_')) {
      const userId = interaction.customId.replace('ban_watchlist_', '');
      await handleBanButton(interaction, userId);
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'guard') return;

  const group = interaction.options.getSubcommandGroup(false);
  const sub = interaction.options.getSubcommand(false);

  try {
    // ── Subcommand groups ────────────────────────────────────────────────────
    if (group === 'raid-mode') return await handleRaidMode(interaction);
    if (group === 'watchlist') return await handleWatchlist(interaction);
    if (group === 'mod') return await handleMod(interaction);
    if (group === 'webhook') return await handleWebhook(interaction);
    if (group === 'trust') return await handleTrust(interaction);
    if (group === 'backup') return await handleBackup(interaction);

    // ── Top-level subcommands ────────────────────────────────────────────────
    if (sub === 'lockdown' || sub === 'unlock') return await handleLockdown(interaction);
    if (sub === 'quarantine') return await handleQuarantine(interaction);
    if (sub === 'audit') return await handleAudit(interaction);
    if (sub === 'inspect') return await handleInspect(interaction);
    if (sub === 'incidents') return await handleIncidents(interaction);
    if (sub === 'hierarchy-check') return await handleHierarchyCheck(interaction);
    if (sub === 'help') return await handleHelp(interaction);
    if (sub === 'tour') return await handleTour(interaction);

  } catch (err) {
    console.error(`[Guard] Error handling /${group ?? ''}${group ? ' ' : ''}${sub}:`, err);
    const msg = { content: 'An error occurred while executing that command.', ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(msg).catch(() => {});
    } else {
      await interaction.reply(msg).catch(() => {});
    }
  }
});

// ── Bot added to guild — auto-backup ─────────────────────────────────────────
client.on('guildCreate', async (guild) => {
  console.log(`[Guard] Joined guild: ${guild.name}`);
  const { createBackup } = require('./handlers/backup');
  await createBackup(guild, client.user).catch(() => {});
});

// ── Login ─────────────────────────────────────────────────────────────────────
const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('[Guard] ERROR: BOT_TOKEN is not set. Please configure it in your environment secrets.');
  process.exit(1);
}

client.login(token).catch(err => {
  console.error('[Guard] Failed to login:', err.message);
  process.exit(1);
});
