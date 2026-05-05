const { ChannelType, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MessageFlags } = require('discord.js');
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

  const lines = [`## ${BRAND_NAME} | ${type}`];

  if (user)      lines.push(`**User:** ${user.tag ?? user.username} (\`${user.id}\`)`);
  if (moderator) lines.push(`**Moderator:** ${moderator.tag ?? moderator.username} (\`${moderator.id}\`)`);
  if (reason)    lines.push(`**Reason:** ${reason}`);
  if (extra) {
    for (const [name, value] of Object.entries(extra)) {
      lines.push(`**${name}:** ${value}`);
    }
  }

  const c = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${BRAND_NAME}`));

  await channel.send({
    components: [c],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});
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
