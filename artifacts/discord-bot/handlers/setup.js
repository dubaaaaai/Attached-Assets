const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags
} = require('discord.js');
const { successContainer, errorContainer, BRAND_COLOR, CV2 } = require('../utils/embeds');

const INFO_CHANNEL_ID     = '1500484880281239722';
const COURSES_CHANNEL_ID  = '1500485422093172848';

async function handleSetupInfo(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const channel = interaction.guild.channels.cache.get(INFO_CHANNEL_ID);
  if (!channel) {
    return interaction.editReply({
      components: [errorContainer(`Info channel \`${INFO_CHANNEL_ID}\` not found.`)],
      flags: CV2
    });
  }

  const container = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Course Hub'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'Welcome to **Course Hub** — your destination for professional digital courses.\n\n' +
      'We offer top-quality training delivered by experienced professionals:\n\n' +
      '**🎨 GFX Design Course** — R$400\n' +
      'Master professional graphic design from scratch. Perfect for beginners and creatives.\n\n' +
      '**🤖 Bot Development Course** — R$1,000\n' +
      'Build powerful Discord bots with Node.js & discord.js v14. Full source code included.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'Use the buttons below to browse our courses, view pricing, or get help from our team.'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub'));

  const channelUrl = `https://discord.com/channels/${interaction.guild.id}/${COURSES_CHANNEL_ID}`;

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel('Pricing')
      .setStyle(ButtonStyle.Link)
      .setURL(channelUrl)
      .setEmoji('🏷️'),
    new ButtonBuilder()
      .setLabel('Courses')
      .setStyle(ButtonStyle.Link)
      .setURL(channelUrl)
      .setEmoji('📚')
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ch_support')
      .setLabel('Support')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('🎫'),
    new ButtonBuilder()
      .setCustomId('ch_order')
      .setLabel('Open Order')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('🛒')
  );

  await channel.send({
    components: [container, row1, row2],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(err => {
    console.error('[Setup] Failed to post info panel:', err.message);
  });

  return interaction.editReply({
    components: [successContainer('Info Panel Posted', `Panel has been posted to ${channel}.`)],
    flags: CV2
  });
}

async function handleSetupCourses(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const channel = interaction.guild.channels.cache.get(COURSES_CHANNEL_ID);
  if (!channel) {
    return interaction.editReply({
      components: [errorContainer(`Courses channel \`${COURSES_CHANNEL_ID}\` not found.`)],
      flags: CV2
    });
  }

  const container = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Course Hub | Courses & Pricing'))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '### 🎨 GFX Design Course — R$400\n' +
      'Master professional graphic design from scratch. This course covers everything from fundamentals to advanced techniques.\n\n' +
      '**What you get:**\n' +
      '• Full course materials & resources\n' +
      '• 1-on-1 support from your instructor\n' +
      '• Lifetime access to updates\n' +
      '• Certificate of completion'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      '### 🤖 Bot Development Course — R$1,000\n' +
      'Build powerful, feature-rich Discord bots with Node.js and discord.js v14. Learn from real-world examples.\n\n' +
      '**What you get:**\n' +
      '• Full source code included\n' +
      '• Step-by-step video lessons\n' +
      '• 1-on-1 support from your instructor\n' +
      '• Lifetime access to updates'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      'Click a **Purchase** button below to open an order and get started today!'
    ))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('-# Course Hub • All prices in Robux (R$)'));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ch_order_gfx')
      .setLabel('Purchase GFX Design — R$400')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('🎨'),
    new ButtonBuilder()
      .setCustomId('ch_order_bot')
      .setLabel('Purchase Bot Dev — R$1,000')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('🤖')
  );

  await channel.send({
    components: [container, row],
    flags: [MessageFlags.IsComponentsV2]
  }).catch(err => {
    console.error('[Setup] Failed to post courses panel:', err.message);
  });

  return interaction.editReply({
    components: [successContainer('Courses Panel Posted', `Panel has been posted to ${channel}.`)],
    flags: CV2
  });
}

module.exports = { handleSetupInfo, handleSetupCourses };
