const { ChannelType, GuildVerificationLevel, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MessageFlags } = require('discord.js');
const db = require('../database');
const { successContainer, errorContainer, BRAND_COLOR, BRAND_NAME, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction, recordIncident, getModLogsChannel } = require('../utils/logger');

const RAID_JOIN_THRESHOLD = 10;
const RAID_WINDOW_MS = 60_000;

async function enableRaidMode(guild, minutes, activatedBy) {
  const duration = minutes ?? 30;
  db.prepare(`UPDATE raid_mode SET active=1, activated_at=?, duration_minutes=?, activated_by=? WHERE id=1`)
    .run(Date.now(), duration, activatedBy?.tag ?? 'System');

  for (const [, channel] of guild.channels.cache) {
    if (channel.type === ChannelType.GuildText) {
      await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false }).catch(() => {});
    }
  }

  await guild.edit({ verificationLevel: GuildVerificationLevel.High }).catch(() => {});

  await logModAction(guild, {
    type: 'RAID MODE ENABLED',
    moderator: activatedBy,
    reason: `Duration: ${duration} minutes`,
    extra: { 'Activated By': activatedBy?.tag ?? 'Auto-Detection', 'Duration': `${duration} minutes` }
  });

  recordIncident('RAID_MODE_ON', null, activatedBy, `Raid mode enabled for ${duration} minutes`);

  setTimeout(() => disableRaidMode(guild, null), duration * 60_000);
}

async function disableRaidMode(guild, activatedBy) {
  const row = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();
  if (!row?.active) return;

  db.prepare(`UPDATE raid_mode SET active=0, activated_at=0, duration_minutes=30, activated_by=NULL WHERE id=1`).run();

  for (const [, channel] of guild.channels.cache) {
    if (channel.type === ChannelType.GuildText) {
      await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: null }).catch(() => {});
    }
  }

  await guild.edit({ verificationLevel: GuildVerificationLevel.None }).catch(() => {});

  await logModAction(guild, { type: 'RAID MODE DISABLED', moderator: activatedBy, reason: 'Raid mode lifted' });
  recordIncident('RAID_MODE_OFF', null, activatedBy, 'Raid mode disabled');
}

async function checkAutoRaid(member) {
  const guild = member.guild;
  const now = Date.now();
  const cutoff = now - RAID_WINDOW_MS;

  db.prepare('INSERT INTO join_log (user_id, joined_at) VALUES (?, ?)').run(member.id, now);
  db.prepare('DELETE FROM join_log WHERE joined_at < ?').run(cutoff);

  const recentJoins = db.prepare('SELECT COUNT(*) as cnt FROM join_log WHERE joined_at >= ?').get(cutoff);
  const raidRow = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();

  if (!raidRow?.active && recentJoins.cnt >= RAID_JOIN_THRESHOLD) {
    const modChan = await getModLogsChannel(guild);
    if (modChan) {
      const c = new ContainerBuilder().setAccentColor(0xB71C1C);
      c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | AUTO RAID DETECTED`));
      c.addSeparatorComponents(new SeparatorBuilder());
      c.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**${recentJoins.cnt} accounts joined within 60 seconds.**\nRaid mode has been automatically enabled.`
      ));
      c.addSeparatorComponents(new SeparatorBuilder());
      c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${BRAND_NAME}`));
      await modChan.send({ components: [c], flags: [MessageFlags.IsComponentsV2] }).catch(() => {});
    }
    await enableRaidMode(guild, 30, null);
  }
}

async function handleRaidMode(interaction) {
  const sub = interaction.options.getSubcommand();
  const guild = interaction.guild;

  if (sub === 'on') {
    const minutes = interaction.options.getInteger('minutes') ?? 30;
    const row = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();
    if (row?.active) {
      return interaction.reply({
        components: [errorContainer('Raid mode is already active.')],
        flags: CV2_EPHEMERAL
      });
    }
    await interaction.deferReply({ ephemeral: true });
    await enableRaidMode(guild, minutes, interaction.user);
    return interaction.editReply({
      components: [successContainer('Raid Mode Enabled',
        `Raid mode is now active for **${minutes} minutes**.\nAll channels locked, verification raised.`)],
      flags: CV2
    });
  }

  if (sub === 'off') {
    const row = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();
    if (!row?.active) {
      return interaction.reply({
        components: [errorContainer('Raid mode is not currently active.')],
        flags: CV2_EPHEMERAL
      });
    }
    await interaction.deferReply({ ephemeral: true });
    await disableRaidMode(guild, interaction.user);
    return interaction.editReply({
      components: [successContainer('Raid Mode Disabled', 'Channels unlocked, verification restored.')],
      flags: CV2
    });
  }

  if (sub === 'status') {
    const row = db.prepare('SELECT * FROM raid_mode WHERE id=1').get();
    const body = [
      `**Status:** ${row?.active ? '🔴 ACTIVE' : '🟢 Inactive'}`,
      `**Duration:** ${row?.duration_minutes ? `${row.duration_minutes} min` : 'N/A'}`,
      `**Activated By:** ${row?.activated_by ?? 'N/A'}`,
      `**Activated At:** ${row?.active && row?.activated_at ? `<t:${Math.floor(row.activated_at / 1000)}:R>` : 'N/A'}`
    ].join('\n');
    return interaction.reply({
      components: [successContainer('Raid Mode Status', body)],
      flags: CV2_EPHEMERAL
    });
  }
}

module.exports = { handleRaidMode, enableRaidMode, disableRaidMode, checkAutoRaid };
