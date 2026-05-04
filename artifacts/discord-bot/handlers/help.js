const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MessageFlags } = require('discord.js');
const { BRAND_COLOR, BRAND_NAME, CV2_EPHEMERAL } = require('../utils/embeds');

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

function _sep()    { return new SeparatorBuilder(); }
function _footer(text) { return new TextDisplayBuilder().setContent(`-# ${text}`); }

async function handleHelp(interaction) {
  const c = new ContainerBuilder().setAccentColor(BRAND_COLOR);
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | Command Reference`));
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent('All commands require **Manage Server** permission.\nAll mod actions are logged to **#mod-logs**.'));

  for (const step of TOUR_STEPS) {
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${step.title}\n${step.description}`));
  }

  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(_footer(`${BRAND_NAME} • Course Hub — GFX Design $400 | Bot Dev $1,000`));

  return interaction.reply({
    components: [c],
    flags: CV2_EPHEMERAL
  });
}

async function handleTour(interaction) {
  const firstContainer = new ContainerBuilder().setAccentColor(BRAND_COLOR);
  firstContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | Interactive Tour`));
  firstContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
    `Welcome to **Course Hub Guard**! Here's a step-by-step walkthrough of every feature.\nThere are **${TOUR_STEPS.length} sections** below.`
  ));
  firstContainer.addSeparatorComponents(_sep());
  firstContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${TOUR_STEPS[0].title}\n${TOUR_STEPS[0].description}`));
  firstContainer.addSeparatorComponents(_sep());
  firstContainer.addTextDisplayComponents(_footer(`Page 1 of ${TOUR_STEPS.length} • ${BRAND_NAME}`));

  await interaction.reply({
    components: [firstContainer],
    flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral]
  });

  for (let i = 1; i < TOUR_STEPS.length; i++) {
    const c = new ContainerBuilder().setAccentColor(BRAND_COLOR);
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | Tour — Part ${i + 1}`));
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`### ${TOUR_STEPS[i].title}\n${TOUR_STEPS[i].description}`));
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(_footer(`Page ${i + 1} of ${TOUR_STEPS.length} • ${BRAND_NAME}`));

    await interaction.followUp({
      components: [c],
      flags: [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral]
    });
  }
}

module.exports = { handleHelp, handleTour };
