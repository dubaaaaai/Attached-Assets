const { ChannelType } = require('discord.js');
const { successContainer, errorContainer, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction, recordIncident } = require('../utils/logger');

async function handleLockdown(interaction) {
  const sub = interaction.options.getSubcommand();
  const guild = interaction.guild;

  if (sub === 'lockdown') {
    await interaction.deferReply({ ephemeral: true });

    let locked = 0;
    for (const [, channel] of guild.channels.cache) {
      if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false }).catch(() => {});
        locked++;
      }
    }

    await logModAction(guild, { type: 'LOCKDOWN', moderator: interaction.user, reason: `${locked} channels locked` });
    recordIncident('LOCKDOWN', null, interaction.user, `${locked} channels locked`);

    return interaction.editReply({
      components: [successContainer('Server Lockdown',
        `All **${locked}** text channels have been locked.\nSend Message permission removed from @everyone.`)],
      flags: CV2
    });
  }

  if (sub === 'unlock') {
    await interaction.deferReply({ ephemeral: true });

    let unlocked = 0;
    for (const [, channel] of guild.channels.cache) {
      if (channel.type === ChannelType.GuildText) {
        await channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: null }).catch(() => {});
        unlocked++;
      }
    }

    await logModAction(guild, { type: 'UNLOCK', moderator: interaction.user, reason: `${unlocked} channels unlocked` });
    recordIncident('UNLOCK', null, interaction.user, `${unlocked} channels unlocked`);

    return interaction.editReply({
      components: [successContainer('Server Unlocked',
        `All **${unlocked}** text channels have been unlocked.\nDefault permissions restored for @everyone.`)],
      flags: CV2
    });
  }
}

module.exports = { handleLockdown };
