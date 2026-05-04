const { EmbedBuilder } = require('discord.js');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');
const { logModAction, recordIncident, recordModAction } = require('../utils/logger');

async function handleMod(interaction) {
  const sub = interaction.options.getSubcommand();
  const user = interaction.options.getUser('user');

  // ── warn ────────────────────────────────────────────────────────────────────
  if (sub === 'warn') {
    const reason = interaction.options.getString('reason');

    db.prepare(`
      INSERT INTO warnings (user_id, username, reason, warned_by, warned_by_id, warned_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(user.id, user.tag ?? user.username, reason, interaction.user.tag, interaction.user.id, Date.now());

    recordModAction('WARN', user, interaction.user, reason);
    recordIncident('WARN', user, interaction.user, reason);

    // DM the user
    const dmEmbed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Warning`)
      .setDescription(`You have received a warning in **${interaction.guild.name}**.`)
      .addFields({ name: 'Reason', value: reason })
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    await user.send({ embeds: [dmEmbed] }).catch(() => {});

    await logModAction(interaction.guild, { type: 'WARN', user, moderator: interaction.user, reason });

    return interaction.reply({
      embeds: [successEmbed('Warning Issued', `**${user.tag ?? user.username}** has been warned.\n**Reason:** ${reason}`)],
      ephemeral: true
    });
  }

  // ── history ─────────────────────────────────────────────────────────────────
  if (sub === 'history') {
    const warnings = db.prepare('SELECT * FROM warnings WHERE user_id = ? ORDER BY warned_at DESC LIMIT 10').all(user.id);
    const notes = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY added_at DESC LIMIT 5').all(user.id);
    const bans = db.prepare(`SELECT * FROM mod_actions WHERE user_id = ? AND type IN ('BAN','QUARANTINE','KICK') ORDER BY created_at DESC LIMIT 5`).all(user.id);

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Mod History — ${user.tag ?? user.username}`)
      .setThumbnail(user.displayAvatarURL())
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    if (warnings.length) {
      embed.addFields({
        name: `Warnings (${warnings.length})`,
        value: warnings.map(w => `• ${w.reason} — by ${w.warned_by} ${ts(w.warned_at)}`).join('\n').slice(0, 1024)
      });
    } else {
      embed.addFields({ name: 'Warnings', value: 'None' });
    }

    if (bans.length) {
      embed.addFields({
        name: `Bans/Kicks (${bans.length})`,
        value: bans.map(b => `• [${b.type}] ${b.reason} — by ${b.moderator} ${ts(b.created_at)}`).join('\n').slice(0, 1024)
      });
    } else {
      embed.addFields({ name: 'Bans/Kicks', value: 'None' });
    }

    if (notes.length) {
      embed.addFields({
        name: `Staff Notes (${notes.length})`,
        value: notes.map(n => `• ${n.note} — by ${n.added_by} ${ts(n.added_at)}`).join('\n').slice(0, 1024)
      });
    } else {
      embed.addFields({ name: 'Staff Notes', value: 'None' });
    }

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  // ── note ────────────────────────────────────────────────────────────────────
  if (sub === 'note') {
    const note = interaction.options.getString('note');

    db.prepare(`
      INSERT INTO notes (user_id, username, note, added_by, added_by_id, added_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(user.id, user.tag ?? user.username, note, interaction.user.tag, interaction.user.id, Date.now());

    await logModAction(interaction.guild, { type: 'STAFF NOTE', user, moderator: interaction.user, reason: note });

    return interaction.reply({
      embeds: [successEmbed('Note Saved', `Note saved for **${user.tag ?? user.username}**.\n**Note:** ${note}`)],
      ephemeral: true
    });
  }

  // ── ban-history ─────────────────────────────────────────────────────────────
  if (sub === 'ban-history') {
    const actions = db.prepare(`
      SELECT * FROM mod_actions WHERE user_id = ? AND type IN ('BAN','QUARANTINE','KICK','UNBAN')
      ORDER BY created_at DESC LIMIT 25
    `).all(user.id);

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Ban History — ${user.tag ?? user.username}`)
      .setThumbnail(user.displayAvatarURL())
      .setDescription(actions.length
        ? actions.map(a => `**[${a.type}]** ${ts(a.created_at)}\nReason: ${a.reason}\nBy: ${a.moderator}`).join('\n\n').slice(0, 4000)
        : 'No ban/kick history found.'
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  // ── action-log ──────────────────────────────────────────────────────────────
  if (sub === 'action-log') {
    const actions = db.prepare('SELECT * FROM mod_actions WHERE user_id = ? ORDER BY created_at DESC LIMIT 25').all(user.id);

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Action Log — ${user.tag ?? user.username}`)
      .setThumbnail(user.displayAvatarURL())
      .setDescription(actions.length
        ? actions.map(a => `**[${a.type}]** ${ts(a.created_at)}\nReason: ${a.reason}\nBy: ${a.moderator}`).join('\n\n').slice(0, 4000)
        : 'No mod actions found.'
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

module.exports = { handleMod };
