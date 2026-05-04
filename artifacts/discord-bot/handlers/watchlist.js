const { ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
const db = require('../database');
const { successContainer, errorContainer, profileContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, ThumbnailBuilder, SectionBuilder, MessageFlags } = require('../utils/embeds');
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
    await logModAction(interaction.guild, { type: 'WATCHLIST ADD', user, moderator: interaction.user, reason });

    return interaction.reply({
      components: [successContainer('Watchlist Updated',
        `**${user.tag ?? user.username}** has been added to the watchlist.\n**Reason:** ${reason}`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'remove') {
    const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
    if (!row) return interaction.reply({
      components: [errorContainer(`${user.tag ?? user.username} is not on the watchlist.`)],
      flags: CV2_EPHEMERAL
    });

    db.prepare('DELETE FROM watchlist WHERE user_id = ?').run(user.id);
    recordModAction('WATCHLIST_REMOVE', user, interaction.user, 'Removed from watchlist');
    await logModAction(interaction.guild, { type: 'WATCHLIST REMOVE', user, moderator: interaction.user, reason: 'Removed from watchlist' });

    return interaction.reply({
      components: [successContainer('Watchlist Updated',
        `**${user.tag ?? user.username}** has been removed from the watchlist.`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'check') {
    const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
    if (!row) {
      return interaction.reply({
        components: [successContainer('Watchlist Check',
          `**${user.tag ?? user.username}** is **not** on the watchlist.`)],
        flags: CV2_EPHEMERAL
      });
    }

    const body = [
      `**User:** ${row.username} (<@${row.user_id}>)`,
      `**User ID:** \`${row.user_id}\``,
      `**Reason:** ${row.reason}`,
      `**Added By:** ${row.added_by}`,
      `**Added:** ${ts(row.added_at)}`
    ].join('\n');

    return interaction.reply({
      components: [profileContainer(
        `${BRAND_NAME} | Watchlist Match`,
        body,
        user.displayAvatarURL()
      )],
      flags: CV2_EPHEMERAL
    });
  }
}

async function checkWatchlistOnJoin(member) {
  const { guild } = member;
  const user = member.user;
  const row = db.prepare('SELECT * FROM watchlist WHERE user_id = ?').get(user.id);
  if (!row) return;

  recordIncident('WATCHLIST_JOIN', user, null, `Watchlisted user joined: ${row.reason}`);

  const body = [
    `**Username:** ${user.tag ?? user.username}`,
    `**User ID:** \`${user.id}\``,
    `**Reason:** ${row.reason}`,
    `**Added By:** ${row.added_by}`,
    `**Added:** ${ts(row.added_at)}`
  ].join('\n');

  const c = new ContainerBuilder().setAccentColor(0xB71C1C);
  const section = new SectionBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | WATCHLIST ALERT — User Joined`))
    .setThumbnailAccessory(new (require('discord.js').ThumbnailBuilder)().setURL(user.displayAvatarURL()));
  c.addSectionComponents(section);
  c.addSeparatorComponents(new SeparatorBuilder());
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(body));
  c.addSeparatorComponents(new SeparatorBuilder());
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${BRAND_NAME}`));

  const banButton = new ButtonBuilder()
    .setCustomId(`ban_watchlist_${user.id}`)
    .setLabel('Ban User')
    .setStyle(ButtonStyle.Danger);

  const actionRow = new ActionRowBuilder().addComponents(banButton);

  const modChan = await getModLogsChannel(guild);
  if (modChan) {
    await modChan.send({
      components: [c, actionRow],
      flags: [MessageFlags.IsComponentsV2]
    }).catch(() => {});
  }

  const managers = guild.members.cache.filter(m => !m.user.bot && m.permissions.has('ManageGuild'));
  for (const [, manager] of managers) {
    await manager.send({
      components: [c, actionRow],
      flags: [MessageFlags.IsComponentsV2]
    }).catch(() => {});
  }
}

module.exports = { handleWatchlist, checkWatchlistOnJoin };
