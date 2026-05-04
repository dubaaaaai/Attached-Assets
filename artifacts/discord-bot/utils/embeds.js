const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  MessageFlags
} = require('discord.js');

const BRAND_COLOR = 0xE53935;
const BRAND_NAME = 'Course Hub Guard';

const CV2            = [MessageFlags.IsComponentsV2];
const CV2_EPHEMERAL  = [MessageFlags.IsComponentsV2, MessageFlags.Ephemeral];

function _sep()    { return new SeparatorBuilder(); }
function _footer() { return new TextDisplayBuilder().setContent(`-# ${BRAND_NAME}`); }

function successContainer(title, description) {
  const c = new ContainerBuilder().setAccentColor(BRAND_COLOR);
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | ${title}`));
  if (description) {
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));
  }
  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(_footer());
  return c;
}

function errorContainer(description) {
  const c = new ContainerBuilder().setAccentColor(0xB71C1C);
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | Error`));
  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));
  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(_footer());
  return c;
}

function infoContainer(title, description) {
  const c = new ContainerBuilder().setAccentColor(0x212121);
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | ${title}`));
  if (description) {
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));
  }
  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(_footer());
  return c;
}

function profileContainer(title, description, thumbURL, accentColor) {
  const color = accentColor ?? BRAND_COLOR;
  const c = new ContainerBuilder().setAccentColor(color);
  if (thumbURL) {
    const section = new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${title}`))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbURL));
    c.addSectionComponents(section);
  } else {
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${title}`));
  }
  if (description) {
    c.addSeparatorComponents(_sep());
    c.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));
  }
  c.addSeparatorComponents(_sep());
  c.addTextDisplayComponents(_footer());
  return c;
}

function ts(unixMs) {
  return `<t:${Math.floor((unixMs || Date.now()) / 1000)}:R>`;
}

module.exports = {
  successContainer, errorContainer, infoContainer, profileContainer,
  BRAND_COLOR, BRAND_NAME, ts, CV2, CV2_EPHEMERAL, MessageFlags,
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SectionBuilder, ThumbnailBuilder
};
