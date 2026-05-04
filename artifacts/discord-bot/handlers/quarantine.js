const { successContainer, errorContainer, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction, recordIncident, recordModAction } = require('../utils/logger');

async function handleQuarantine(interaction) {
  const user = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');
  const guild = interaction.guild;

  await interaction.deferReply({ ephemeral: true });

  try {
    await guild.members.ban(user.id, { reason: `[Course Hub Guard] Quarantine: ${reason}` });
  } catch (err) {
    return interaction.editReply({
      components: [errorContainer(`Failed to ban **${user.tag ?? user.username}**: ${err.message}`)],
      flags: CV2
    });
  }

  recordModAction('QUARANTINE', user, interaction.user, reason);
  recordIncident('QUARANTINE', user, interaction.user, reason);

  await logModAction(guild, { type: 'QUARANTINE (BAN)', user, moderator: interaction.user, reason });

  return interaction.editReply({
    components: [successContainer('User Quarantined',
      `**${user.tag ?? user.username}** (${user.id}) has been banned.\n**Reason:** ${reason}`)],
    flags: CV2
  });
}

async function handleBanButton(interaction, userId) {
  const guild = interaction.guild;
  if (!guild) return interaction.reply({ content: 'This button must be used in a server.', ephemeral: true });

  const member = interaction.member;
  if (!member?.permissions.has('BanMembers')) {
    return interaction.reply({ content: 'You do not have permission to ban members.', ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const user = await interaction.client.users.fetch(userId);
    await guild.members.ban(userId, { reason: `[Course Hub Guard] Banned via watchlist alert by ${interaction.user.tag}` });

    recordModAction('BAN', user, interaction.user, 'Banned via watchlist alert');
    recordIncident('BAN_WATCHLIST', user, interaction.user, 'Banned via watchlist alert button');

    await logModAction(guild, {
      type: 'BAN (Watchlist Alert)',
      user,
      moderator: interaction.user,
      reason: 'Banned via watchlist alert'
    });

    return interaction.editReply({ content: `Successfully banned <@${userId}>.` });
  } catch (err) {
    return interaction.editReply({ content: `Failed to ban user: ${err.message}` });
  }
}

module.exports = { handleQuarantine, handleBanButton };
