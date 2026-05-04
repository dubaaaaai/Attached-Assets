const { ChannelType, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MessageFlags } = require('discord.js');
const db = require('../database');
const { successContainer, errorContainer, BRAND_NAME, ts, CV2, CV2_EPHEMERAL } = require('../utils/embeds');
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

    const body = allWebhooks.length
      ? allWebhooks.map(wh => {
          const status = trusted.includes(wh.id) ? '✅ Trusted' : '⚠️ Untrusted';
          return `**${wh.name}** (\`${wh.id}\`)\nChannel: <#${wh.channelId}> | ${status}`;
        }).join('\n\n').slice(0, 3500)
      : 'No webhooks found in this server.';

    return interaction.editReply({
      components: [successContainer('Webhook List', body)],
      flags: CV2
    });
  }

  if (sub === 'trust') {
    const id = interaction.options.getString('id');
    db.prepare(`
      INSERT OR REPLACE INTO trusted_webhooks (webhook_id, webhook_name, channel_id, added_by, added_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, 'Unknown', 'Unknown', interaction.user.tag, Date.now());

    return interaction.reply({
      components: [successContainer('Webhook Trusted',
        `Webhook \`${id}\` has been added to the trusted list.`)],
      flags: CV2_EPHEMERAL
    });
  }

  if (sub === 'untrust') {
    const id = interaction.options.getString('id');
    const row = db.prepare('SELECT * FROM trusted_webhooks WHERE webhook_id = ?').get(id);
    if (!row) return interaction.reply({
      components: [errorContainer(`Webhook \`${id}\` is not on the trusted list.`)],
      flags: CV2_EPHEMERAL
    });

    db.prepare('DELETE FROM trusted_webhooks WHERE webhook_id = ?').run(id);
    return interaction.reply({
      components: [successContainer('Webhook Untrusted',
        `Webhook \`${id}\` has been removed from the trusted list.`)],
      flags: CV2_EPHEMERAL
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
        const c = new ContainerBuilder().setAccentColor(0xB71C1C);
        c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | Untrusted Webhook Deleted`));
        c.addSeparatorComponents(new SeparatorBuilder());
        c.addTextDisplayComponents(new TextDisplayBuilder().setContent([
          `**Webhook Name:** ${hookName}`,
          `**Webhook ID:** \`${hookId}\``,
          `**Channel:** <#${channel.id}>`,
          `**Action:** Auto-deleted (not on trusted list)`
        ].join('\n')));
        c.addSeparatorComponents(new SeparatorBuilder());
        c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${BRAND_NAME}`));

        await modChan.send({
          components: [c],
          flags: [MessageFlags.IsComponentsV2]
        }).catch(() => {});
      }
    }
  }
}

module.exports = { handleWebhook, handleWebhookUpdate };
