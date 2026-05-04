const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const db = require('../database');
const { successEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');

const DANGEROUS_PERMS = [
  ['Administrator', PermissionFlagsBits.Administrator],
  ['Manage Server', PermissionFlagsBits.ManageGuild],
  ['Manage Roles', PermissionFlagsBits.ManageRoles],
  ['Manage Channels', PermissionFlagsBits.ManageChannels],
  ['Manage Webhooks', PermissionFlagsBits.ManageWebhooks],
  ['Ban Members', PermissionFlagsBits.BanMembers],
  ['Kick Members', PermissionFlagsBits.KickMembers],
  ['Mention Everyone', PermissionFlagsBits.MentionEveryone],
];

async function handleAudit(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  await guild.roles.fetch();

  const lines = [];
  for (const [, role] of guild.roles.cache) {
    if (role.id === guild.id) continue; // skip @everyone
    const found = DANGEROUS_PERMS.filter(([, flag]) => role.permissions.has(flag)).map(([name]) => name);
    if (found.length) {
      lines.push(`**${role.name}** (${role.members.size} members): ${found.join(', ')}`);
    }
  }

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | Permission Audit`)
    .setDescription(lines.length ? lines.join('\n').slice(0, 4000) : 'No dangerous permissions found. Server looks clean.')
    .addFields({ name: 'Roles Scanned', value: `${guild.roles.cache.size}`, inline: true })
    .addFields({ name: 'Risky Roles Found', value: `${lines.length}`, inline: true })
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();

  return interaction.editReply({ embeds: [embed] });
}

async function handleInspect(interaction) {
  const user = interaction.options.getUser('user');

  const incidents = db.prepare(`
    SELECT * FROM incidents WHERE user_id = ? ORDER BY created_at DESC LIMIT 25
  `).all(user.id);

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | Inspect — ${user.tag ?? user.username}`)
    .setThumbnail(user.displayAvatarURL())
    .setDescription(incidents.length
      ? incidents.map(i => `**[${i.type}]** ${ts(i.created_at)}\n${i.details}\nBy: ${i.moderator}`).join('\n\n').slice(0, 4000)
      : 'No incidents found for this user.'
    )
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleIncidents(interaction) {
  const incidents = db.prepare('SELECT * FROM incidents ORDER BY created_at DESC LIMIT 25').all();

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | Last 25 Incidents`)
    .setDescription(incidents.length
      ? incidents.map(i => `**[${i.type}]** ${ts(i.created_at)} — ${i.username ?? 'N/A'}\n${i.details}`).join('\n\n').slice(0, 4000)
      : 'No incidents recorded yet.'
    )
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleHierarchyCheck(interaction) {
  await interaction.deferReply({ ephemeral: true });
  const guild = interaction.guild;
  await guild.roles.fetch();
  await guild.members.fetchMe();

  const botMember = guild.members.me;
  const botHighest = botMember.roles.highest.position;
  const issues = [];

  for (const [, role] of guild.roles.cache) {
    if (role.managed) continue;
    const hasDanger = DANGEROUS_PERMS.some(([, flag]) => role.permissions.has(flag));
    if (hasDanger && role.position >= botHighest) {
      issues.push(`**${role.name}** (pos: ${role.position}) has dangerous perms but is above or equal to my highest role.`);
    }
  }

  // Check if bot has Administrator
  if (!botMember.permissions.has(PermissionFlagsBits.Administrator)) {
    issues.push('I do not have Administrator permission — some protection features may not work.');
  }

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | Hierarchy Check`)
    .setDescription(issues.length ? issues.join('\n').slice(0, 4000) : 'Role hierarchy looks safe. No issues detected.')
    .addFields({ name: 'My Highest Role Position', value: `${botHighest}`, inline: true })
    .addFields({ name: 'Issues Found', value: `${issues.length}`, inline: true })
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();

  return interaction.editReply({ embeds: [embed] });
}

module.exports = { handleAudit, handleInspect, handleIncidents, handleHierarchyCheck };
