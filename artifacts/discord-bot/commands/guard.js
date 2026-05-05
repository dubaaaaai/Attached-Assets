const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const data = new SlashCommandBuilder()
  .setName('guard')
  .setDescription('Course Hub Guard protection and moderation commands')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

  // ── Top-level subcommands ──────────────────────────────────────────────────
  .addSubcommand(sub =>
    sub.setName('lockdown').setDescription('Remove Send Message permission from @everyone in all channels')
  )
  .addSubcommand(sub =>
    sub.setName('unlock').setDescription('Restore default channel permissions for @everyone')
  )
  .addSubcommand(sub =>
    sub.setName('quarantine')
      .setDescription('Immediately ban a user with a logged reason')
      .addUserOption(opt => opt.setName('user').setDescription('User to ban').setRequired(true))
      .addStringOption(opt => opt.setName('reason').setDescription('Reason for ban').setRequired(true))
  )
  .addSubcommand(sub =>
    sub.setName('audit').setDescription('Scan all roles for dangerous permissions')
  )
  .addSubcommand(sub =>
    sub.setName('inspect')
      .setDescription('Show recent bot incidents involving a member')
      .addUserOption(opt => opt.setName('user').setDescription('Member to inspect').setRequired(true))
  )
  .addSubcommand(sub =>
    sub.setName('incidents').setDescription('List the last 25 server incidents')
  )
  .addSubcommand(sub =>
    sub.setName('hierarchy-check').setDescription('Validate the role hierarchy is safe')
  )
  .addSubcommand(sub =>
    sub.setName('help').setDescription('Show all Course Hub Guard commands')
  )
  .addSubcommand(sub =>
    sub.setName('tour').setDescription('Interactive walkthrough of all bot features')
  )

  // ── setup group ────────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('setup').setDescription('Post server panels and information embeds')
      .addSubcommand(sub =>
        sub.setName('info').setDescription('Post the welcome/info panel to the info channel')
      )
      .addSubcommand(sub =>
        sub.setName('courses').setDescription('Post the courses & pricing panel to the courses channel')
      )
  )

  // ── raid-mode group ────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('raid-mode').setDescription('Raid mode controls')
      .addSubcommand(sub =>
        sub.setName('on').setDescription('Enable raid mode (locks channels, raises verification)')
          .addIntegerOption(opt =>
            opt.setName('minutes').setDescription('Duration in minutes (default: 30)').setRequired(false).setMinValue(1).setMaxValue(1440)
          )
      )
      .addSubcommand(sub =>
        sub.setName('off').setDescription('Disable raid mode')
      )
      .addSubcommand(sub =>
        sub.setName('status').setDescription('Check current raid mode state')
      )
  )

  // ── watchlist group ────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('watchlist').setDescription('Known raider / threat watchlist')
      .addSubcommand(sub =>
        sub.setName('add').setDescription('Flag a user as a known raider or threat')
          .addUserOption(opt => opt.setName('user').setDescription('User to flag').setRequired(true))
          .addStringOption(opt => opt.setName('reason').setDescription('Reason for flagging').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('remove').setDescription('Remove a user from the watchlist')
          .addUserOption(opt => opt.setName('user').setDescription('User to remove').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('check').setDescription('Check if a user is flagged')
          .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(true))
      )
  )

  // ── mod group ──────────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('mod').setDescription('Moderation tools')
      .addSubcommand(sub =>
        sub.setName('warn').setDescription('Warn a user and DM them')
          .addUserOption(opt => opt.setName('user').setDescription('User to warn').setRequired(true))
          .addStringOption(opt => opt.setName('reason').setDescription('Reason for warning').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('history').setDescription('Show all warnings, notes, and bans for a user')
          .addUserOption(opt => opt.setName('user').setDescription('User to look up').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('note').setDescription('Save a private staff note (not visible to user)')
          .addUserOption(opt => opt.setName('user').setDescription('User').setRequired(true))
          .addStringOption(opt => opt.setName('note').setDescription('Note content').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('ban-history').setDescription('Show ban/kick history for a user')
          .addUserOption(opt => opt.setName('user').setDescription('User to look up').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('action-log').setDescription('Show all mod actions involving a user')
          .addUserOption(opt => opt.setName('user').setDescription('User to look up').setRequired(true))
      )
  )

  // ── webhook group ──────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('webhook').setDescription('Webhook security management')
      .addSubcommand(sub =>
        sub.setName('list').setDescription('List all webhooks with trusted/untrusted status')
      )
      .addSubcommand(sub =>
        sub.setName('trust').setDescription('Mark a webhook as trusted')
          .addStringOption(opt => opt.setName('id').setDescription('Webhook ID').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('untrust').setDescription('Remove a webhook from the trusted list')
          .addStringOption(opt => opt.setName('id').setDescription('Webhook ID').setRequired(true))
      )
  )

  // ── trust group ────────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('trust').setDescription('Bot trust list management')
      .addSubcommand(sub =>
        sub.setName('add').setDescription('Add a bot to the trusted allowlist')
          .addUserOption(opt => opt.setName('bot').setDescription('Bot user to trust').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('list').setDescription('List all trusted bots')
      )
      .addSubcommand(sub =>
        sub.setName('remove').setDescription('Remove a bot from the trusted allowlist')
          .addUserOption(opt => opt.setName('bot').setDescription('Bot user to remove').setRequired(true))
      )
  )

  // ── backup group ───────────────────────────────────────────────────────────
  .addSubcommandGroup(group =>
    group.setName('backup').setDescription('Server backup management')
      .addSubcommand(sub =>
        sub.setName('create').setDescription('Create a new server backup')
      )
      .addSubcommand(sub =>
        sub.setName('list').setDescription('Show all server backups')
      )
      .addSubcommand(sub =>
        sub.setName('info').setDescription('Show details of a specific backup')
          .addStringOption(opt => opt.setName('id').setDescription('Backup ID').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('delete').setDescription('Delete a backup')
          .addStringOption(opt => opt.setName('id').setDescription('Backup ID').setRequired(true))
      )
      .addSubcommand(sub =>
        sub.setName('restore').setDescription('Restore roles and channels from a backup (additive, non-destructive)')
          .addStringOption(opt => opt.setName('id').setDescription('Backup ID').setRequired(true))
      )
  );

module.exports = { data };
