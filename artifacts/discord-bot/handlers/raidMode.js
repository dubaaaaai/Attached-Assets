const { ChannelType, GuildVerificationLevel, EmbedBuilder } = require('discord.js');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME } = require('../utils/embeds');
const { logModAction, recordIncident, getModLogsChannel } = require('../utils/logger');

const RAID_JOIN_THRESHOLD = 10;
const RAID_WINDOW_MS = 60_000;

async function enableRaidMode(guild, minutes, activatedBy) {
  const duration = minutes ?? 30;
  db.prepare(`UPDATE raid_mode SET active=1, activated_at=?, duration_minutes=?, activated_by=? WHERE id=1`)
    .run(Date.now(), duration, activatedBy?.tag ?? 'System');

  // Lock all text channels
  for (const [, channel] of guild.channels.cache) {
    if (channel.type === ChannelType.GuildText) {
      await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false }).catch(() => {});
    }
  }

  // Raise verification level
  await guild.edit({ verificationLevel: GuildVerificationLevel.High }).catch(() => {});

  await logModAction(guild, {
    type: 'RAID MODE ENABLED',
    moderator: activatedBy,
    reason: `Duration: ${duration} minutes`,
    extra: { 'Activated By': activatedBy?.tag ?? 'Auto-Detection', 'Duration': `${duration} minutes` }
  });

  recordIncident('RAID_MODE_ON', null, activatedBy, `Raid mode enabled for ${duration} minutes`);

  // Auto-disable after duration
  setTimeout(() => disableRaidMode(guild, null), duration * 60_000);
}

async function disableRaidMode(guild, activatedBy) {
  const row = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();
  if (!row?.active) return;

  db.prepare(`UPDATE raid_mode SET active=0, activated_at=0, duration_minutes=30, activated_by=NULL WHERE id=1`).run();

  // Unlock all text channels
  for (const [, channel] of guild.channels.cache) {
    if (channel.type === ChannelType.GuildText) {
      await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: null }).catch(() => {});
    }
  }

  // Restore normal verification
  await guild.edit({ verificationLevel: GuildVerificationLevel.None }).catch(() => {});

  await logModAction(guild, {
    type: 'RAID MODE DISABLED',
    moderator: activatedBy,
    reason: 'Raid mode lifted'
  });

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
      const embed = new EmbedBuilder()
        .setColor(BRAND_COLOR)
        .setTitle(`${BRAND_NAME} | AUTO RAID DETECTED`)
        .setDescription(`**${recentJoins.cnt} accounts joined within 60 seconds.**\nRaid mode has been automatically enabled.`)
        .setTimestamp()
        .setFooter({ text: BRAND_NAME });
      await modChan.send({ embeds: [embed] }).catch(() => {});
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
      return interaction.reply({ embeds: [errorEmbed('Raid mode is already active.')], ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    await enableRaidMode(guild, minutes, interaction.user);
    return interaction.editReply({ embeds: [successEmbed('Raid Mode Enabled', `Raid mode is now active for **${minutes} minutes**.\nAll channels locked, verification raised.`)] });

  } else if (sub === 'off') {
    const row = db.prepare('SELECT active FROM raid_mode WHERE id=1').get();
    if (!row?.active) {
      return interaction.reply({ embeds: [errorEmbed('Raid mode is not currently active.')], ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    await disableRaidMode(guild, interaction.user);
    return interaction.editReply({ embeds: [successEmbed('Raid Mode Disabled', 'Channels unlocked, verification restored.')] });

  } else if (sub === 'status') {
    const row = db.prepare('SELECT * FROM raid_mode WHERE id=1').get();
    const embed = successEmbed('Raid Mode Status', null)
      .addFields(
        { name: 'Status', value: row?.active ? 'ACTIVE' : 'Inactive', inline: true },
        { name: 'Duration', value: row?.duration_minutes ? `${row.duration_minutes} min` : 'N/A', inline: true },
        { name: 'Activated By', value: row?.activated_by ?? 'N/A', inline: true },
        { name: 'Activated At', value: row?.active && row?.activated_at ? `<t:${Math.floor(row.activated_at / 1000)}:R>` : 'N/A', inline: true }
      );
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

module.exports = { handleRaidMode, enableRaidMode, disableRaidMode, checkAutoRaid };
