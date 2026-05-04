const { EmbedBuilder } = require('discord.js');
const { randomUUID } = require('crypto');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');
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
      embeds: [successEmbed('Backup Created', `**Backup ID:** \`${result.id}\`\nRoles: ${result.roleCount} | Channels: ${result.channelCount}`)]
    });
  }

  if (sub === 'list') {
    const backups = db.prepare('SELECT id, name, created_at, created_by, role_count, channel_count FROM backups ORDER BY created_at DESC').all();

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Server Backups`)
      .setDescription(backups.length
        ? backups.map(b => `**\`${b.id}\`** — ${ts(b.created_at)}\nBy: ${b.created_by} | Roles: ${b.role_count} | Channels: ${b.channel_count}`).join('\n\n').slice(0, 4000)
        : 'No backups found. Use `/guard backup create` to make one.'
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (sub === 'info') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({ embeds: [errorEmbed(`No backup found with ID \`${id}\`.`)], ephemeral: true });

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Backup Info — ${backup.id}`)
      .addFields(
        { name: 'ID', value: backup.id, inline: true },
        { name: 'Created', value: ts(backup.created_at), inline: true },
        { name: 'Created By', value: backup.created_by, inline: true },
        { name: 'Roles', value: `${backup.role_count}`, inline: true },
        { name: 'Channels', value: `${backup.channel_count}`, inline: true }
      )
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (sub === 'delete') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({ embeds: [errorEmbed(`No backup found with ID \`${id}\`.`)], ephemeral: true });

    db.prepare('DELETE FROM backups WHERE id = ?').run(id);
    return interaction.reply({
      embeds: [successEmbed('Backup Deleted', `Backup \`${id}\` has been permanently deleted.`)],
      ephemeral: true
    });
  }

  if (sub === 'restore') {
    const id = interaction.options.getString('id').toUpperCase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(id);
    if (!backup) return interaction.reply({ embeds: [errorEmbed(`No backup found with ID \`${id}\`.`)], ephemeral: true });

    await interaction.deferReply({ ephemeral: true });

    const { roles, channels } = JSON.parse(backup.data);
    let restoredRoles = 0;
    let restoredChannels = 0;

    // Additive role restore — only add missing roles (don't modify existing)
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

    // Additive channel permission restore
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
      embeds: [successEmbed('Backup Restored', `Restored from backup \`${id}\`.\n+${restoredRoles} missing roles created\n${restoredChannels} channel permissions updated`)]
    });
  }
}

module.exports = { handleBackup, createBackup };
