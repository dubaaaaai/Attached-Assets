const { EmbedBuilder, ChannelType } = require('discord.js');
const { BRAND_COLOR, BRAND_NAME } = require('./embeds');
const db = require('../database');

async function getModLogsChannel(guild) {
  return guild.channels.cache.find(
    c => c.name === 'mod-logs' && c.type === ChannelType.GuildText
  );
}

async function logModAction(guild, options) {
  const { type, user, moderator, reason, extra } = options;
  const channel = await getModLogsChannel(guild);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | ${type}`)
    .setTimestamp()
    .setFooter({ text: BRAND_NAME });

  if (user) {
    embed.addFields(
      { name: 'User', value: `${user.tag ?? user.username} (${user.id})`, inline: true }
    );
  }
  if (moderator) {
    embed.addFields(
      { name: 'Moderator', value: `${moderator.tag ?? moderator.username} (${moderator.id})`, inline: true }
    );
  }
  if (reason) {
    embed.addFields({ name: 'Reason', value: reason });
  }
  if (extra) {
    for (const [name, value] of Object.entries(extra)) {
      embed.addFields({ name, value: String(value) });
    }
  }

  await channel.send({ embeds: [embed] }).catch(() => {});
}

function recordIncident(type, user, moderator, details) {
  db.prepare(`
    INSERT INTO incidents (type, user_id, username, details, moderator, moderator_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    type,
    user?.id ?? 'N/A',
    user?.tag ?? user?.username ?? 'Unknown',
    details,
    moderator?.tag ?? moderator?.username ?? 'System',
    moderator?.id ?? '0',
    Date.now()
  );
}

function recordModAction(type, user, moderator, reason) {
  db.prepare(`
    INSERT INTO mod_actions (type, user_id, username, moderator, moderator_id, reason, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    type,
    user?.id ?? 'N/A',
    user?.tag ?? user?.username ?? 'Unknown',
    moderator?.tag ?? moderator?.username ?? 'System',
    moderator?.id ?? '0',
    reason ?? 'No reason provided',
    Date.now()
  );
}

module.exports = { logModAction, recordIncident, recordModAction, getModLogsChannel };
