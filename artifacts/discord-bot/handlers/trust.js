const db = require('../database');
const { successContainer, errorContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction } = require('../utils/logger');

async function handleTrust(interaction) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'add') {
    const bot = interaction.options.getUser('bot');
    if (!bot.bot) {
      return interaction.reply({
        components: [errorContainer(`${bot.tag ?? bot.username} is not a bot.`)],
        flags: CV2_EPHEMERAL
      });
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
      components: [successContainer('Bot Trusted',
        `**${bot.tag ?? bot.username}** has been added to the trusted bots list.`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'list') {
    const bots = db.prepare('SELECT * FROM trusted_bots ORDER BY added_at DESC').all();
    const body = bots.length
      ? bots.map(b => `• **${b.bot_name}** (\`${b.bot_id}\`)\n  Added by ${b.added_by} ${ts(b.added_at)}`).join('\n')
      : 'No trusted bots configured.';

    return interaction.reply({
      components: [successContainer('Trusted Bots', body)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'remove') {
    const bot = interaction.options.getUser('bot');
    const row = db.prepare('SELECT * FROM trusted_bots WHERE bot_id = ?').get(bot.id);
    if (!row) {
      return interaction.reply({
        components: [errorContainer(`${bot.tag ?? bot.username} is not on the trusted list.`)],
        flags: CV2_EPHEMERAL
      });
    }

    db.prepare('DELETE FROM trusted_bots WHERE bot_id = ?').run(bot.id);

    await logModAction(interaction.guild, {
      type: 'BOT UNTRUSTED',
      user: bot,
      moderator: interaction.user,
      reason: 'Removed from trusted bots list'
    });

    return interaction.reply({
      components: [successContainer('Bot Removed',
        `**${bot.tag ?? bot.username}** has been removed from the trusted bots list.`)],
      flags: CV2_EPHEMERAL
    });
  }
}

module.exports = { handleTrust };
