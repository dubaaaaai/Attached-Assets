const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');
const { logModAction } = require('../utils/logger');

async function handleTrust(interaction) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'add') {
    const bot = interaction.options.getUser('bot');
    if (!bot.bot) {
      return interaction.reply({ embeds: [errorEmbed(`${bot.tag ?? bot.username} is not a bot.`)], ephemeral: true });
    }

    db.prepare(`
      INSERT OR REPLACE INTO trusted_bots (bot_id, bot_name, added_by, added_by_id, added_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(bot.id, bot.tag ?? bot.username, interaction.user.tag, interaction.user.id, Date.now());

    await logModAction(interaction.guild, {
      type: 'BOT TRUSTED',
      user: bot,
      moderator: interaction.user,
      reason: 'Added to trusted bots list'
    });

    return interaction.reply({
      embeds: [successEmbed('Bot Trusted', `**${bot.tag ?? bot.username}** has been added to the trusted bots list.`)],
      ephemeral: true
    });
  }

  if (sub === 'list') {
    const bots = db.prepare('SELECT * FROM trusted_bots ORDER BY added_at DESC').all();

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Trusted Bots`)
      .setDescription(bots.length
        ? bots.map(b => `• **${b.bot_name}** (\`${b.bot_id}\`)\n  Added by ${b.added_by} ${ts(b.added_at)}`).join('\n')
        : 'No trusted bots configured.'
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (sub === 'remove') {
    const bot = interaction.options.getUser('bot');
    const row = db.prepare('SELECT * FROM trusted_bots WHERE bot_id = ?').get(bot.id);
    if (!row) {
      return interaction.reply({ embeds: [errorEmbed(`${bot.tag ?? bot.username} is not on the trusted list.`)], ephemeral: true });
    }

    db.prepare('DELETE FROM trusted_bots WHERE bot_id = ?').run(bot.id);

    await logModAction(interaction.guild, {
      type: 'BOT UNTRUSTED',
      user: bot,
      moderator: interaction.user,
      reason: 'Removed from trusted bots list'
    });

    return interaction.reply({
      embeds: [successEmbed('Bot Removed', `**${bot.tag ?? bot.username}** has been removed from the trusted bots list.`)],
      ephemeral: true
    });
  }
}

module.exports = { handleTrust };
