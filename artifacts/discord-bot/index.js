require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  ChannelType,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  MessageFlags
} = require('discord.js');

const db = require('./database');
const { BRAND_COLOR, BRAND_NAME, CV2 } = require('./utils/embeds');
const { getModLogsChannel, recordIncident } = require('./utils/logger');

const { handleRaidMode, checkAutoRaid }                       = require('./handlers/raidMode');
const { handleWatchlist, checkWatchlistOnJoin }               = require('./handlers/watchlist');
const { handleMod }                                           = require('./handlers/moderation');
const { handleLockdown }                                      = require('./handlers/lockdown');
const { handleQuarantine, handleBanButton }                   = require('./handlers/quarantine');
const { handleAudit, handleInspect, handleIncidents, handleHierarchyCheck } = require('./handlers/audit');
const { handleWebhook, handleWebhookUpdate }                  = require('./handlers/webhook');
const { handleTrust }                                         = require('./handlers/trust');
const { handleBackup }                                        = require('./handlers/backup');
const { handleHelp, handleTour }                              = require('./handlers/help');
const { handleAskMessage }                                    = require('./handlers/ask');
const { handleSetupInfo, handleSetupCourses }                 = require('./handlers/setup');
const {
  handleSupportButton,
  handleOrderButton,
  handleSupportModalSubmit,
  handleOrderModalSubmit,
  handleClaimTicket,
  handleCloseTicket
} = require('./handlers/tickets');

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

  const raidRow = db.prepare('SELECT * FROM raid_mode WHERE id=1').get();
  if (raidRow?.active && raidRow.activated_at && raidRow.duration_minutes) {
    const elapsed   = Date.now() - raidRow.activated_at;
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

  await checkAutoRaid(member);
  await checkWatchlistOnJoin(member);

  const welcomeChannel = guild.channels.cache.find(
    c => c.name === 'welcome' && c.type === ChannelType.GuildText
  );
  if (welcomeChannel) {
    const c = new ContainerBuilder().setAccentColor(BRAND_COLOR);

    const section = new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## ${BRAND_NAME} | Welcome to Course Hub!\nHey ${user}, welcome to **Course Hub**! We're glad to have you here.`
        )
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ dynamic: true })));
    c.addSectionComponents(section);

    c.addSeparatorComponents(new SeparatorBuilder());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '**GFX Design Course — R$400**\nMaster professional graphic design from scratch. Perfect for beginners and creatives.\n\n' +
      '**Bot Development Course — R$1,000**\nBuild powerful Discord bots with Node.js and discord.js v14. Full source code included.\n\n' +
      '**Purchase a Course**\nBrowse our courses and buy yours here: <#1500485422093172848>'
    ));

    c.addSeparatorComponents(new SeparatorBuilder());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${BRAND_NAME} • Course Hub Community`));

    await welcomeChannel.send({
      content: `Welcome, ${user}!`,
      components: [c],
      flags: [MessageFlags.IsComponentsV2]
    }).catch(() => {});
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

  // ── Modals ────────────────────────────────────────────────────────────────
  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'ch_support_modal') {
      return await handleSupportModalSubmit(interaction);
    }
    if (interaction.customId.startsWith('ch_order_modal_')) {
      const courseType = interaction.customId.replace('ch_order_modal_', '');
      return await handleOrderModalSubmit(interaction, courseType);
    }
    return;
  }

  // ── Buttons ───────────────────────────────────────────────────────────────
  if (interaction.isButton()) {
    // Watchlist ban
    if (interaction.customId.startsWith('ban_watchlist_')) {
      const userId = interaction.customId.replace('ban_watchlist_', '');
      return await handleBanButton(interaction, userId);
    }
    // Support ticket open
    if (interaction.customId === 'ch_support') {
      return await handleSupportButton(interaction);
    }
    // Order open (generic)
    if (interaction.customId === 'ch_order') {
      return await handleOrderButton(interaction, 'generic');
    }
    // Purchase specific course
    if (interaction.customId === 'ch_order_gfx') {
      return await handleOrderButton(interaction, 'gfx');
    }
    if (interaction.customId === 'ch_order_bot') {
      return await handleOrderButton(interaction, 'bot');
    }
    // Claim ticket
    if (interaction.customId.startsWith('ch_claim_')) {
      const channelId = interaction.customId.replace('ch_claim_', '');
      return await handleClaimTicket(interaction, channelId);
    }
    // Close ticket
    if (interaction.customId.startsWith('ch_close_')) {
      const channelId = interaction.customId.replace('ch_close_', '');
      return await handleCloseTicket(interaction, channelId);
    }
    return;
  }

  // ── Slash commands ────────────────────────────────────────────────────────
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'guard') return;

  const group = interaction.options.getSubcommandGroup(false);
  const sub   = interaction.options.getSubcommand(false);

  try {
    if (group === 'setup') {
      if (sub === 'info')     return await handleSetupInfo(interaction);
      if (sub === 'courses')  return await handleSetupCourses(interaction);
    }

    if (group === 'raid-mode') return await handleRaidMode(interaction);
    if (group === 'watchlist') return await handleWatchlist(interaction);
    if (group === 'mod')       return await handleMod(interaction);
    if (group === 'webhook')   return await handleWebhook(interaction);
    if (group === 'trust')     return await handleTrust(interaction);
    if (group === 'backup')    return await handleBackup(interaction);

    if (sub === 'lockdown' || sub === 'unlock') return await handleLockdown(interaction);
    if (sub === 'quarantine')      return await handleQuarantine(interaction);
    if (sub === 'audit')           return await handleAudit(interaction);
    if (sub === 'inspect')         return await handleInspect(interaction);
    if (sub === 'incidents')       return await handleIncidents(interaction);
    if (sub === 'hierarchy-check') return await handleHierarchyCheck(interaction);
    if (sub === 'help')            return await handleHelp(interaction);
    if (sub === 'tour')            return await handleTour(interaction);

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
