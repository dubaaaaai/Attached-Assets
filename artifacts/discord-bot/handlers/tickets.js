const {
  ModalBuilder, TextInputBuilder, TextInputStyle,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder,
  AttachmentBuilder, ChannelType, PermissionFlagsBits, MessageFlags
} = require('discord.js');
const db = require('../database');
const { successContainer, errorContainer, BRAND_COLOR, BRAND_NAME, CV2, CV2_EPHEMERAL } = require('../utils/embeds');

const TICKET_CATEGORY_ID = '1500518780495859953';

function findSupportRole(guild) {
  const priorities = ['support team', 'support', 'staff', 'management', 'moderator', 'mod', 'admin'];
  for (const name of priorities) {
    const role = guild.roles.cache.find(r => r.name.toLowerCase() === name);
    if (role) return role;
  }
  return guild.roles.cache.find(r =>
    ['support', 'staff', 'management'].some(kw => r.name.toLowerCase().includes(kw))
  ) ?? null;
}

function sanitizeName(username) {
  return username.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20).replace(/-+$/, '');
}

function controlsRow(channelId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ch_claim_${channelId}`)
      .setLabel('Claim')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('📋'),
    new ButtonBuilder()
      .setCustomId(`ch_close_${channelId}`)
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒')
  );
}

function buildRulesDM() {
  return new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Course Hub | Server Rules'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '**1.** No NSFW or slurs of any kind\n' +
      '**2.** Listen to staff the first time, every time\n' +
      '**3.** Be respectful — no drama, no politics, no homophobia\n\n' +
      'Failure to follow these rules may result in a warning or ban.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub • A support agent will be with you shortly'));
}

function buildTosDM() {
  return new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Course Hub | Pricing & Terms of Service'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '**🎨 GFX Design Course** — R$400\n' +
      '**🤖 Bot Development Course** — R$1,000'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '**Terms of Service:**\n' +
      '• All sales are final — no refunds after course access is granted\n' +
      '• You may not redistribute, resell, or share course content\n' +
      '• Payment must be completed in full before access is granted\n' +
      '• Course Hub reserves the right to revoke access for ToS violations\n' +
      '• By purchasing, you agree to abide by Course Hub server rules'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'Payment is made via Roblox (Robux). A staff member will guide you through the process.\n\n' +
      '-# Course Hub • A staff member will be with you shortly'
    ));
}

// ── Support button → show modal ───────────────────────────────────────────────
async function handleSupportButton(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('ch_support_modal')
    .setTitle('Open a Support Ticket');

  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('reason')
        .setLabel('Why do you need support?')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Describe your issue in as much detail as possible...')
        .setRequired(true)
        .setMaxLength(1000)
    )
  );

  await interaction.showModal(modal);
}

// ── Order button → show modal ─────────────────────────────────────────────────
async function handleOrderButton(interaction, courseType) {
  let title = 'Open an Order';
  let courseLine = '';

  if (courseType === 'gfx') {
    title = 'Purchase GFX Design Course';
    courseLine = 'GFX Design Course — R$400';
  } else if (courseType === 'bot') {
    title = 'Purchase Bot Development Course';
    courseLine = 'Bot Development Course — R$1,000';
  }

  const modal = new ModalBuilder()
    .setCustomId(`ch_order_modal_${courseType}`)
    .setTitle(title);

  if (courseType === 'generic') {
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('course')
          .setLabel('Which course are you interested in?')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('GFX Design (R$400) or Bot Development (R$1,000)')
          .setRequired(true)
          .setMaxLength(100)
      )
    );
  } else {
    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('course')
          .setLabel('Course')
          .setStyle(TextInputStyle.Short)
          .setValue(courseLine)
          .setRequired(true)
      )
    );
  }

  modal.addComponents(
    new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('details')
        .setLabel('Any additional details or questions?')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('e.g. your Roblox username, questions about the course...')
        .setRequired(false)
        .setMaxLength(500)
    )
  );

  await interaction.showModal(modal);
}

// ── Create support ticket channel ─────────────────────────────────────────────
async function handleSupportModalSubmit(interaction) {
  const reason = interaction.fields.getTextInputValue('reason');
  const guild = interaction.guild;
  const user = interaction.user;

  await interaction.deferReply({ ephemeral: true });

  const supportRole = findSupportRole(guild);
  const safeName = sanitizeName(user.username);

  let channel;
  try {
    channel = await guild.channels.create({
      name: `support-${safeName}`,
      type: ChannelType.GuildText,
      parent: TICKET_CATEGORY_ID,
      permissionOverwrites: [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: user.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
        },
        ...(supportRole ? [{
          id: supportRole.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
        }] : [])
      ]
    });
  } catch (err) {
    return interaction.editReply({
      components: [errorContainer(`Failed to create ticket channel: ${err.message}`)],
      flags: CV2
    });
  }

  db.prepare(`
    INSERT OR IGNORE INTO tickets (channel_id, user_id, username, reason, type, created_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(channel.id, user.id, user.username, reason, 'support', Date.now(), 'open');

  const container = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## 🎫 Course Hub | Support Ticket'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `**Opened by:** ${user}\n` +
      `**Reason:** ${reason}`
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'A staff member will be with you shortly. Please be patient and do not ping staff repeatedly.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(controlsRow(channel.id))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub • Support Ticket'));

  const pingContent = `${user}${supportRole ? ` ${supportRole}` : ''}`;

  await channel.send({
    content: pingContent,
    components: [container],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});

  await user.send({
    components: [buildRulesDM()],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});

  return interaction.editReply({
    components: [successContainer('Ticket Opened', `Your support ticket has been created: ${channel}`)],
    flags: CV2
  });
}

// ── Create order ticket channel ───────────────────────────────────────────────
async function handleOrderModalSubmit(interaction, courseType) {
  const course = interaction.fields.getTextInputValue('course');
  const details = interaction.fields.getTextInputValue('details').trim();
  const guild = interaction.guild;
  const user = interaction.user;

  await interaction.deferReply({ ephemeral: true });

  const supportRole = findSupportRole(guild);
  const safeName = sanitizeName(user.username);

  let channel;
  try {
    channel = await guild.channels.create({
      name: `order-${safeName}`,
      type: ChannelType.GuildText,
      parent: TICKET_CATEGORY_ID,
      permissionOverwrites: [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: user.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
        },
        ...(supportRole ? [{
          id: supportRole.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
        }] : [])
      ]
    });
  } catch (err) {
    return interaction.editReply({
      components: [errorContainer(`Failed to create order channel: ${err.message}`)],
      flags: CV2
    });
  }

  db.prepare(`
    INSERT OR IGNORE INTO tickets (channel_id, user_id, username, reason, type, course, created_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(channel.id, user.id, user.username, details || 'No additional details', 'order', course, Date.now(), 'open');

  const container = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## 🛒 Course Hub | Order'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `**Customer:** ${user}\n` +
      `**Course:** ${course}` +
      (details ? `\n**Additional Details:** ${details}` : '')
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'A staff member will assist you with your order shortly. Please have your payment ready.\n' +
      'Our Pricing & Terms of Service have been sent to you via private message.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(controlsRow(channel.id))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub • Order Ticket'));

  const pingContent = `${user}${supportRole ? ` ${supportRole}` : ''}`;

  await channel.send({
    content: pingContent,
    components: [container],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});

  await user.send({
    components: [buildTosDM()],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});

  return interaction.editReply({
    components: [successContainer('Order Opened', `Your order channel has been created: ${channel}`)],
    flags: CV2
  });
}

// ── Claim ticket ──────────────────────────────────────────────────────────────
async function handleClaimTicket(interaction, channelId) {
  const ticket = db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId);
  if (!ticket) {
    return interaction.reply({
      components: [errorContainer('Ticket not found in database.')],
      flags: CV2_EPHEMERAL
    });
  }

  if (ticket.claimed_by) {
    return interaction.reply({
      components: [errorContainer(`This ticket is already claimed by **${ticket.claimed_by}**.`)],
      flags: CV2_EPHEMERAL
    });
  }

  db.prepare('UPDATE tickets SET claimed_by = ?, claimed_by_id = ? WHERE channel_id = ?')
    .run(interaction.user.tag, interaction.user.id, channelId);

  const claimed = new ContainerBuilder()
    .setAccentColor(0x2ECC71)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## ✅ Course Hub | Ticket Claimed'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `**Claimed by:** ${interaction.user}\n\n` +
      `${interaction.user} is now assisting you. Please describe your issue and wait for a response.`
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ch_claim_${channelId}`)
          .setLabel(`Claimed by ${interaction.user.username}`)
          .setStyle(ButtonStyle.Success)
          .setEmoji('✅')
          .setDisabled(true),
        new ButtonBuilder()
          .setCustomId(`ch_close_${channelId}`)
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🔒')
      )
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub'));

  await interaction.update({
    components: [claimed],
    flags: [MessageFlags.IsComponentsV2]
  });
}

// ── Close ticket + transcript ─────────────────────────────────────────────────
async function handleCloseTicket(interaction, channelId) {
  const ticket = db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId);
  const channel = interaction.channel;

  await interaction.deferUpdate();

  let messages = [];
  try {
    const fetched = await channel.messages.fetch({ limit: 100 });
    messages = [...fetched.values()].reverse().map(m => ({
      author: m.author.tag ?? m.author.username,
      authorId: m.author.id,
      content: m.content || '[no text content]',
      timestamp: new Date(m.createdTimestamp).toISOString(),
      attachments: [...m.attachments.values()].map(a => a.url)
    }));
  } catch (err) {
    // continue without messages
  }

  const transcript = {
    ticket_id: ticket?.id ?? 'unknown',
    type: ticket?.type ?? 'unknown',
    channel: channel.name,
    opened_by: ticket?.username ?? 'unknown',
    opened_by_id: ticket?.user_id ?? 'unknown',
    course: ticket?.course ?? null,
    reason: ticket?.reason ?? null,
    claimed_by: ticket?.claimed_by ?? null,
    opened_at: ticket ? new Date(ticket.created_at).toISOString() : null,
    closed_at: new Date().toISOString(),
    closed_by: interaction.user.tag,
    message_count: messages.length,
    messages
  };

  const buffer = Buffer.from(JSON.stringify(transcript, null, 2), 'utf-8');
  const attachment = new AttachmentBuilder(buffer, { name: `transcript-${channel.name}.json` });

  if (ticket?.user_id) {
    try {
      const opener = await interaction.client.users.fetch(ticket.user_id);
      const transcriptContainer = new ContainerBuilder()
        .setAccentColor(0xB71C1C)
        .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Course Hub | Ticket Closed'))
        .addSeparatorComponents(new SeparatorBuilder())
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(
          `Your **${ticket.type}** ticket in **Course Hub** has been closed by **${interaction.user.tag}**.\n\n` +
          'Your full conversation transcript is attached below.'
        ))
        .addSeparatorComponents(new SeparatorBuilder())
        .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub • Thank you for using our services'));

      await opener.send({
        components: [transcriptContainer],
        files: [attachment],
        flags: [MessageFlags.IsComponentsV2]
      });
    } catch (err) {
      // DMs disabled — skip silently
    }
  }

  db.prepare("UPDATE tickets SET status = 'closed' WHERE channel_id = ?").run(channelId);

  const closing = new ContainerBuilder()
    .setAccentColor(0xB71C1C)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## 🔒 Course Hub | Ticket Closed'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `Closed by ${interaction.user}.\n\n` +
      'A transcript has been sent to the ticket owner via private message.\n' +
      'This channel will be deleted in **5 seconds**.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub'));

  await channel.send({
    components: [closing],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(() => {});

  setTimeout(() => channel.delete('[Course Hub Guard] Ticket closed').catch(() => {}), 5000);
}

module.exports = {
  handleSupportButton,
  handleOrderButton,
  handleSupportModalSubmit,
  handleOrderModalSubmit,
  handleClaimTicket,
  handleCloseTicket
};
