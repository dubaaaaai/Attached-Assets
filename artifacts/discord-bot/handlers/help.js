const { EmbedBuilder } = require('discord.js');
const { BRAND_COLOR, BRAND_NAME } = require('../utils/embeds');

const TOUR_STEPS = [
  {
    title: 'Raid Protection',
    description: [
      '`/guard raid-mode on [minutes]` — Lock all channels and raise verification',
      '`/guard raid-mode off` — Disable raid mode',
      '`/guard raid-mode status` — Check current state',
      '',
      'Auto-detection: If **10+ accounts** join within **60 seconds**, raid mode activates automatically and alerts mods in #mod-logs.'
    ].join('\n')
  },
  {
    title: 'Watchlist',
    description: [
      '`/guard watchlist add [user] [reason]` — Flag a known raider',
      '`/guard watchlist remove [user]` — Remove from list',
      '`/guard watchlist check [user]` — Check if flagged',
      '',
      'On join, flagged users trigger an alert in #mod-logs (and DM to managers) with a **Ban** button.'
    ].join('\n')
  },
  {
    title: 'Lockdown & Quarantine',
    description: [
      '`/guard lockdown` — Remove Send Message from @everyone in ALL channels',
      '`/guard unlock` — Restore default permissions',
      '`/guard quarantine [user] [reason]` — Instantly ban a user with a logged reason'
    ].join('\n')
  },
  {
    title: 'Moderation Tools',
    description: [
      '`/guard mod warn [user] [reason]` — Warn a user and DM them',
      '`/guard mod history [user]` — All warnings, notes, bans',
      '`/guard mod note [user] [note]` — Private staff note',
      '`/guard mod ban-history [user]` — Ban/kick history',
      '`/guard mod action-log [user]` — All mod actions'
    ].join('\n')
  },
  {
    title: 'Audit & Inspect',
    description: [
      '`/guard audit` — Scan roles for dangerous permissions',
      '`/guard inspect [user]` — Recent incidents for a user',
      '`/guard incidents` — Last 25 server incidents',
      '`/guard hierarchy-check` — Validate role hierarchy safety'
    ].join('\n')
  },
  {
    title: 'Webhook Security',
    description: [
      '`/guard webhook list` — List all webhooks (trusted/untrusted)',
      '`/guard webhook trust [id]` — Mark as trusted',
      '`/guard webhook untrust [id]` — Remove from trusted list',
      '',
      'Any new webhook NOT on the trusted list is **automatically deleted** and reported to #mod-logs.'
    ].join('\n')
  },
  {
    title: 'Bot Trust List',
    description: [
      '`/guard trust add [bot]` — Add to trusted allowlist',
      '`/guard trust list` — View all trusted bots',
      '`/guard trust remove [bot]` — Remove from allowlist'
    ].join('\n')
  },
  {
    title: 'Backup System',
    description: [
      '`/guard backup create` — Snapshot current roles & channel perms',
      '`/guard backup list` — Show all backups',
      '`/guard backup info [id]` — Details of a backup',
      '`/guard backup delete [id]` — Delete a backup',
      '`/guard backup restore [id]` — Restore roles/channels (additive, non-destructive)'
    ].join('\n')
  }
];

async function handleHelp(interaction) {
  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle(`${BRAND_NAME} | Command Reference`)
    .setDescription('All commands require **Manage Server** permission.\nAll mod actions are logged to **#mod-logs**.')
    .setFooter({ text: `${BRAND_NAME} • Course Hub — GFX Design $400 | Bot Dev $1,000` })
    .setTimestamp();

  for (const step of TOUR_STEPS) {
    embed.addFields({ name: step.title, value: step.description });
  }

  return interaction.reply({ embeds: [embed], ephemeral: true });
}

async function handleTour(interaction) {
  await interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(BRAND_COLOR)
        .setTitle(`${BRAND_NAME} | Interactive Tour`)
        .setDescription(`Welcome to **Course Hub Guard**! Here's a step-by-step walkthrough of every feature.\nThere are **${TOUR_STEPS.length} sections** — use the pages below.`)
        .setFooter({ text: `Page 1 of ${TOUR_STEPS.length} • ${BRAND_NAME}` })
        .setTimestamp()
        .addFields({ name: TOUR_STEPS[0].title, value: TOUR_STEPS[0].description })
    ],
    ephemeral: true
  });

  // Send remaining pages as follow-ups (each ephemeral to the same user)
  for (let i = 1; i < TOUR_STEPS.length; i++) {
    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor(BRAND_COLOR)
          .setTitle(`${BRAND_NAME} | Tour — Part ${i + 1}`)
          .addFields({ name: TOUR_STEPS[i].title, value: TOUR_STEPS[i].description })
          .setFooter({ text: `Page ${i + 1} of ${TOUR_STEPS.length} • ${BRAND_NAME}` })
          .setTimestamp()
      ],
      ephemeral: true
    });
  }
}

module.exports = { handleHelp, handleTour };
