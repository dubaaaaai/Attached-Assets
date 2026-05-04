const { randomUUID } = require('crypto');
const db = require('../database');
const { successContainer, errorContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
const { logModAction, recordIncident } = require('../utils/logger');

async function createBackup(guild, moderator) {
  const roles = [];
  for (const [, role] of guild.roles.cache) {
    if (role.id === guild.id) continue;
    roles.push({
      id: role.id,
      name: role.name,
      color: role.color,
      hoist: role.hoist,
      position: role.position,
      permissions: role.permissions.bitfield.toString(),
      mentionable: role.mentionable,
      managed: role.managed
    });
  }

  const channels = [];
  for (const [, channel] of guild.channels.cache) {
    const overwrites = [];
    for (const [, ow] of channel.permissionOverwrites.cache) {
      overwrites.push({
        id: ow.id,
        type: ow.type,
        allow: ow.allow.bitfield.toString(),
        deny: ow.deny.bitfield.toString()
      });
    }
    channels.push({
      id: channel.id,
      name: channel.name,
      type: channel.type,
      parentId: channel.parentId,
      position: channel.position,
      overwrites
    });
  }

  const id = randomUUID().slice(0, 8).toUpperCase();
  const data = JSON.stringify({ roles, channels });

  db.prepare(`
    INSERT INTO backups (id, name, created_at, created_by, created_by_id, role_count, channel_count, data)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    `Backup-${id}`,
    Date.now(),
    moderator?.tag ?? 'System',
    moderator?.id ?? '0',
    roles.length,
    channels.length,
    data
  );

  return { id, roleCount: roles.length, channelCount: channels.length };
}

async function handleBackup(interaction) {
  const sub = interaction.options.getSubcommand();
  const guild = interaction.guild;

  if (sub === 'create') {
    await interaction.deferReply({ ephemeral: true });
    const result = await createBackup(guild, interaction.user);
    recordIncident('BACKUP_CREATED', null, interaction.user, `Backup ID: ${result.id}`);
    return interaction.editReply({
      components: [successContainer('Backup Created',
        `**Backup ID:** \`${result.id}\`\n**Roles:** ${result.roleCount} | **Channels:** ${result.channelCount}`)],
      flags: CV2
    });
  }

  if (sub === 'list') {
    const backups = db.prepare('SELECT id, name, created_at, created_by, role_count, channel_count FROM backups ORDER BY created_at DESC').all();
    const body = backups.length
      ? backups.map(b => `**\`${b.id}\`** — ${ts(b.created_at)}\nBy: ${b.created_by} | Roles: ${b.role_count} | Channels: ${b.channel_count}`).join('\n\n').slice(0, 3500)
      : 'No backups found. Use `/guard backup create` to make one.';
    return interaction.reply({
      components: [successContainer('Server Backups', body)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'info') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({
      components: [errorContainer(`No backup found with ID \`${id}\`.`)],
      flags: CV2_EPHEMERAL
    });

    const body = [
      `**ID:** \`${backup.id}\``,
      `**Created:** ${ts(backup.created_at)}`,
      `**Created By:** ${backup.created_by}`,
      `**Roles:** ${backup.role_count}`,
      `**Channels:** ${backup.channel_count}`
    ].join('\n');

    return interaction.reply({
      components: [successContainer(`Backup Info — ${backup.id}`, body)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'delete') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({
      components: [errorContainer(`No backup found with ID \`${id}\`.`)],
      flags: CV2_EPHEMERAL
    });

    db.prepare('DELETE FROM backups WHERE id = ?').run(id);
    return interaction.reply({
      components: [successContainer('Backup Deleted', `Backup \`${id}\` has been permanently deleted.`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'restore') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({
      components: [errorContainer(`No backup found with ID \`${id}\`.`)],
      flags: CV2_EPHEMERAL
    });

    await interaction.deferReply({ ephemeral: true });

    const { roles, channels } = JSON.parse(backup.data);
    let restoredRoles = 0;
    let restoredChannels = 0;

    const existingRoleNames = new Set(guild.roles.cache.map(r => r.name));
    for (const role of roles) {
      if (!existingRoleNames.has(role.name) && !role.managed) {
        await guild.roles.create({
          name: role.name,
          color: role.color,
          hoist: role.hoist,
          permissions: BigInt(role.permissions),
          mentionable: role.mentionable,
          reason: `[Course Hub Guard] Restored from backup ${id}`
        }).catch(() => {});
        restoredRoles++;
      }
    }

    for (const chanData of channels) {
      const channel = guild.channels.cache.get(chanData.id);
      if (!channel) continue;
      for (const ow of chanData.overwrites) {
        await channel.permissionOverwrites.edit(ow.id, {
          allow: BigInt(ow.allow),
          deny: BigInt(ow.deny)
        }, { reason: `[Course Hub Guard] Restored from backup ${id}` }).catch(() => {});
      }
      restoredChannels++;
    }

    recordIncident('BACKUP_RESTORE', null, interaction.user, `Restored from backup ${id}: +${restoredRoles} roles, ${restoredChannels} channels updated`);
    await logModAction(guild, {
      type: 'BACKUP RESTORE',
      moderator: interaction.user,
      reason: `Restored from backup \`${id}\`: ${restoredRoles} roles added, ${restoredChannels} channel perms updated`
    });

    return interaction.editReply({
      components: [successContainer('Backup Restored',
        `Restored from backup \`${id}\`.\n**+${restoredRoles}** missing roles created\n**${restoredChannels}** channel permissions updated`)],
      flags: CV2
    });
  }
}

module.exports = { handleBackup, createBackup };
