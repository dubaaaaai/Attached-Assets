const { PermissionFlagsBits } = require('discord.js');
const db = require('../database');
const { successContainer, profileContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder } = require('../utils/embeds');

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
    if (role.id === guild.id) continue;
    const found = DANGEROUS_PERMS.filter(([, flag]) => role.permissions.has(flag)).map(([name]) => name);
    if (found.length) {
      lines.push(`**${role.name}** (${role.members.size} members): ${found.join(', ')}`);
    }
  }

  const desc = [
    lines.length
      ? lines.join('\n').slice(0, 3500)
      : 'No dangerous permissions found. Server looks clean.',
    '',
    `**Roles Scanned:** ${guild.roles.cache.size} | **Risky Roles Found:** ${lines.length}`
  ].join('\n');

  return interaction.editReply({
    components: [successContainer('Permission Audit', desc)],
    flags: CV2
  });
}

async function handleInspect(interaction) {
  const user = interaction.options.getUser('user');

  const incidents = db.prepare(`
    SELECT * FROM incidents WHERE user_id = ? ORDER BY created_at DESC LIMIT 25
  `).all(user.id);

  const body = incidents.length
    ? incidents.map(i => `**[${i.type}]** ${ts(i.created_at)}\n${i.details}\nBy: ${i.moderator}`).join('\n\n').slice(0, 3500)
    : 'No incidents found for this user.';

  return interaction.reply({
    components: [profileContainer(
      `${BRAND_NAME} | Inspect — ${user.tag ?? user.username}`,
      body,
      user.displayAvatarURL()
    )],
    flags: CV2_EPHEMERAL
  });
}

async function handleIncidents(interaction) {
  const incidents = db.prepare('SELECT * FROM incidents ORDER BY created_at DESC LIMIT 25').all();

  const body = incidents.length
    ? incidents.map(i => `**[${i.type}]** ${ts(i.created_at)} — ${i.username ?? 'N/A'}\n${i.details}`).join('\n\n').slice(0, 3500)
    : 'No incidents recorded yet.';

  return interaction.reply({
    components: [successContainer('Last 25 Incidents', body)],
    flags: CV2_EPHEMERAL
  });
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

  if (!botMember.permissions.has(PermissionFlagsBits.Administrator)) {
    issues.push('I do not have Administrator permission — some protection features may not work.');
  }

  const desc = [
    issues.length ? issues.join('\n').slice(0, 3500) : 'Role hierarchy looks safe. No issues detected.',
    '',
    `**My Highest Role Position:** ${botHighest} | **Issues Found:** ${issues.length}`
  ].join('\n');

  return interaction.editReply({
    components: [successContainer('Hierarchy Check', desc)],
    flags: CV2
  });
}

module.exports = { handleAudit, handleInspect, handleIncidents, handleHierarchyCheck };
