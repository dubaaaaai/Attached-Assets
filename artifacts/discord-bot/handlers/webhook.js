const { EmbedBuilder, ChannelType } = require('discord.js');
const db = require('../database');
const { successEmbed, errorEmbed, BRAND_COLOR, BRAND_NAME, ts } = require('../utils/embeds');
const { logModAction, recordIncident, getModLogsChannel } = require('../utils/logger');

async function handleWebhook(interaction) {
  const sub = interaction.options.getSubcommand();
  const guild = interaction.guild;

  if (sub === 'list') {
    await interaction.deferReply({ ephemeral: true });

    let allWebhooks = [];
    for (const [, channel] of guild.channels.cache) {
      if (channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement) {
        const hooks = await channel.fetchWebhooks().catch(() => null);
        if (hooks) allWebhooks.push(...hooks.values());
      }
    }

    const trusted = db.prepare('SELECT webhook_id FROM trusted_webhooks').all().map(r => r.webhook_id);

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} | Webhook List`)
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();

    if (!allWebhooks.length) {
      embed.setDescription('No webhooks found in this server.');
    } else {
      embed.setDescription(allWebhooks.map(wh => {
        const status = trusted.includes(wh.id) ? '✅ Trusted' : '⚠️ Untrusted';
        return `**${wh.name}** (ID: \`${wh.id}\`)\nChannel: <#${wh.channelId}> | ${status}`;
      }).join('\n\n').slice(0, 4000));
    }

    return interaction.editReply({ embeds: [embed] });
  }

  if (sub === 'trust') {
    const id = interaction.options.getString('id');
    db.prepare(`
      INSERT OR REPLACE INTO trusted_webhooks (webhook_id, webhook_name, channel_id, added_by, added_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, 'Unknown', 'Unknown', interaction.user.tag, Date.now());

    return interaction.reply({
      embeds: [successEmbed('Webhook Trusted', `Webhook \`${id}\` has been added to the trusted list.`)],
      ephemeral: true
    });
  }

  if (sub === 'untrust') {
    const id = interaction.options.getString('id');
    const row = db.prepare('SELECT * FROM trusted_webhooks WHERE webhook_id = ?').get(id);
    if (!row) return interaction.reply({ embeds: [errorEmbed(`Webhook \`${id}\` is not on the trusted list.`)], ephemeral: true });

    db.prepare('DELETE FROM trusted_webhooks WHERE webhook_id = ?').run(id);
    return interaction.reply({
      embeds: [successEmbed('Webhook Untrusted', `Webhook \`${id}\` has been removed from the trusted list.`)],
      ephemeral: true
    });
  }
}

async function handleWebhookUpdate(channel) {
  const guild = channel.guild;
  if (!guild) return;

  const hooks = await channel.fetchWebhooks().catch(() => null);
  if (!hooks) return;

  const trusted = db.prepare('SELECT webhook_id FROM trusted_webhooks').all().map(r => r.webhook_id);

  for (const [, hook] of hooks) {
    if (!trusted.includes(hook.id)) {
      const hookName = hook.name;
      const hookId = hook.id;
      await hook.delete('[Course Hub Guard] Untrusted webhook auto-removed').catch(() => {});

      recordIncident('UNTRUSTED_WEBHOOK', null, null, `Auto-deleted webhook "${hookName}" (${hookId}) in #${channel.name}`);

      const modChan = await getModLogsChannel(guild);
      if (modChan) {
        const embed = new EmbedBuilder()
          .setColor(0xB71C1C)
          .setTitle(`${BRAND_NAME} | Untrusted Webhook Deleted`)
          .addFields(
            { name: 'Webhook Name', value: hookName, inline: true },
            { name: 'Webhook ID', value: hookId, inline: true },
            { name: 'Channel', value: `<#${channel.id}>`, inline: true },
            { name: 'Action', value: 'Auto-deleted (not on trusted list)' }
          )
          .setFooter({ text: BRAND_NAME })
          .setTimestamp();

        await modChan.send({ embeds: [embed] }).catch(() => {});
      }
    }
  }
}

module.exports = { handleWebhook, handleWebhookUpdate };
