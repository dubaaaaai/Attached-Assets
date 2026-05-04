const db = require('../database');
const { successContainer, errorContainer, profileContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction, recordIncident, recordModAction } = require('../utils/logger');

async function handleMod(interaction) {
  const sub = interaction.options.getSubcommand();
  const user = interaction.options.getUser('user');

  if (sub === 'warn') {
    const reason = interaction.options.getString('reason');

    db.prepare(`
      INSERT INTO warnings (user_id, username, reason, warned_by, warned_by_id, warned_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(user.id, user.tag ?? user.username, reason, interaction.user.tag, interaction.user.id, Date.now());

    recordModAction('WARN', user, interaction.user, reason);
    recordIncident('WARN', user, interaction.user, reason);

    await user.send({
      content: `**${BRAND_NAME} | Warning**\nYou have received a warning in **${interaction.guild.name}**.\n**Reason:** ${reason}`
    }).catch(() => {});

    await logModAction(interaction.guild, { type: 'WARN', user, moderator: interaction.user, reason });

    return interaction.reply({
      components: [successContainer('Warning Issued',
        `**${user.tag ?? user.username}** has been warned.\n**Reason:** ${reason}`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'history') {
    const warnings  = db.prepare('SELECT * FROM warnings WHERE user_id = ? ORDER BY warned_at DESC LIMIT 10').all(user.id);
    const notes     = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY added_at DESC LIMIT 5').all(user.id);
    const bans      = db.prepare(`SELECT * FROM mod_actions WHERE user_id = ? AND type IN ('BAN','QUARANTINE','KICK') ORDER BY created_at DESC LIMIT 5`).all(user.id);

    const warnText = warnings.length
      ? `**Warnings (${warnings.length})**\n` + warnings.map(w => `• ${w.reason} — by ${w.warned_by} ${ts(w.warned_at)}`).join('\n').slice(0, 900)
      : '**Warnings**\nNone';

    const banText = bans.length
      ? `**Bans/Kicks (${bans.length})**\n` + bans.map(b => `• [${b.type}] ${b.reason} — by ${b.moderator} ${ts(b.created_at)}`).join('\n').slice(0, 900)
      : '**Bans/Kicks**\nNone';

    const noteText = notes.length
      ? `**Staff Notes (${notes.length})**\n` + notes.map(n => `• ${n.note} — by ${n.added_by} ${ts(n.added_at)}`).join('\n').slice(0, 900)
      : '**Staff Notes**\nNone';

    const desc = [warnText, banText, noteText].join('\n\n');

    return interaction.reply({
      components: [profileContainer(
        `${BRAND_NAME} | Mod History — ${user.tag ?? user.username}`,
        desc,
        user.displayAvatarURL()
      )],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'note') {
    const note = interaction.options.getString('note');

    db.prepare(`
      INSERT INTO notes (user_id, username, note, added_by, added_by_id, added_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(user.id, user.tag ?? user.username, note, interaction.user.tag, interaction.user.id, Date.now());

    await logModAction(interaction.guild, { type: 'STAFF NOTE', user, moderator: interaction.user, reason: note });

    return interaction.reply({
      components: [successContainer('Note Saved',
        `Note saved for **${user.tag ?? user.username}**.\n**Note:** ${note}`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'ban-history') {
    const actions = db.prepare(`
      SELECT * FROM mod_actions WHERE user_id = ? AND type IN ('BAN','QUARANTINE','KICK','UNBAN')
      ORDER BY created_at DESC LIMIT 25
    `).all(user.id);

    const body = actions.length
      ? actions.map(a => `**[${a.type}]** ${ts(a.created_at)}\nReason: ${a.reason}\nBy: ${a.moderator}`).join('\n\n').slice(0, 3500)
      : 'No ban/kick history found.';

    return interaction.reply({
      components: [profileContainer(
        `${BRAND_NAME} | Ban History — ${user.tag ?? user.username}`,
        body,
        user.displayAvatarURL()
      )],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'action-log') {
    const actions = db.prepare('SELECT * FROM mod_actions WHERE user_id = ? ORDER BY created_at DESC LIMIT 25').all(user.id);

    const body = actions.length
      ? actions.map(a => `**[${a.type}]** ${ts(a.created_at)}\nReason: ${a.reason}\nBy: ${a.moderator}`).join('\n\n').slice(0, 3500)
      : 'No mod actions found.';

    return interaction.reply({
      components: [profileContainer(
        `${BRAND_NAME} | Action Log — ${user.tag ?? user.username}`,
        body,
        user.displayAvatarURL()
      )],
      flags: CV2_EPHEMERAL
    });
  }
}

module.exports = { handleMod };
