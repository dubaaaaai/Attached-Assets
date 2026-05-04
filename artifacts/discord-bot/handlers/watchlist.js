const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');
const { logModAction, recordIncident, recordModAction, getModLogsChannel } = require('../utils/logger');

async function handleWatchlist(interaction) {
  const sub = interaction.options.getSubcommand();
  const user = interaction.options.getUser('user');

  if (sub === 'add') {
    const reason = interaction.options.getString('reason');
    db.prepare(`
      INSERT OR REPLACE INTO watchlist (user_id, username, reason, added_by, added_by_id, added_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(user.id, user.tag ?? user.username, reason, interaction.user.tag, interaction.user.id, Date.now());

    recordModAction('WATCHLIST_ADD', user, interaction.user, reason);
    await logModAction(interaction.guild, {
      type: 'WATCHLIST ADD',
      user, moderator: interaction.user, reason
    });

    return interaction.reply({
      embeds: [successEmbed('Watchlist Updated', `**${user.tag ?? user.username}** has been added to the watchlist.\n**Reason:** ${reason}`)],
      ephemeral: true
    });
  }

  if (sub === 'remove') {
    const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
    if (!row) return interaction.reply({ embeds: [errorEmbed(`${user.tag ?? user.username} is not on the watchlist.`)], ephemeral: true });

    db.prepare('DELETE FROM watchlist WHERE user_id = ?').run(user.id);
    recordModAction('WATCHLIST_REMOVE', user, interaction.user, 'Removed from watchlist');
    await logModAction(interaction.guild, {
      type: 'WATCHLIST REMOVE',
      user, moderator: interaction.user, reason: 'Removed from watchlist'
    });

    return interaction.reply({
      embeds: [successEmbed('Watchlist Updated', `**${user.tag ?? user.username}** has been removed from the watchlist.`)],
      ephemeral: true
    });
  }

  if (sub === 'check') {
    const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
    if (!row) {
      return interaction.reply({
        embeds: [successEmbed('Watchlist Check', `**${user.tag ?? user.username}** is **not** on the watchlist.`)],
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Watchlist Match`)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: 'User', value: `${row.username} (<@${row.user_id}>)`, inline: true },
        { name: 'User ID', value: row.user_id, inline: true },
        { name: 'Reason', value: row.reason },
        { name: 'Added By', value: row.added_by, inline: true },
        { name: 'Added', value: ts(row.added_at), inline: true }
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

async function checkWatchlistOnJoin(member) {
  const { guild } = member;
  const user = member.user;
  const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
  if (!row) return;

  recordIncident('WATCHLIST_JOIN', user, null, `Watchlisted user joined: ${row.reason}`);

  const embed = new EmbedBuilder()
    .setColor(0xB71C1C)
    .setTitle(`${BRAND_NAME} | WATCHLIST ALERT — User Joined`)
    .setThumbnail(user.displayAvatarURL())
    .addFields(
      { name: 'Username', value: `${user.tag ?? user.username}`, inline: true },
      { name: 'User ID', value: user.id, inline: true },
      { name: 'Reason', value: row.reason },
      { name: 'Added By', value: row.added_by, inline: true },
      { name: 'Added', value: ts(row.added_at), inline: true }
    )
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();

  const banButton = new ButtonBuilder()
    .setCustomId(`ban_watchlist_${user.id}`)
    .setLabel('Ban User')
    .setStyle(ButtonStyle.Danger);

  const row2 = new ActionRowBuilder().addComponents(banButton);

  // Alert in mod-logs
  const modChan = await getModLogsChannel(guild);
  if (modChan) {
    await modChan.send({ embeds: [embed], components: [row2] }).catch(() => {});
  }

  // DM all members with Manage Guild perm
  const managers = guild.members.cache.filter(m =>
    !m.user.bot && m.permissions.has('ManageGuild')
  );
  for (const [, manager] of managers) {
    await manager.send({ embeds: [embed], components: [row2] }).catch(() => {});
  }
}

module.exports = { handleWatchlist, checkWatchlistOnJoin };
