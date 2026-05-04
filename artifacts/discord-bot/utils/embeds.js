const { EmbedBuilder } = require('discord.js');

const BRAND_COLOR = 0xE53935;
const BRAND_NAME = 'Course Hub Guard';

function baseEmbed() {
  return new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();
}

function successEmbed(title, description) {
  return baseEmbed()
    .setTitle(`${BRAND_NAME} | ${title}`)
    .setDescription(description ?? null);
}

function errorEmbed(description) {
  return new EmbedBuilder()
    .setColor(0xB71C1C)
    .setTitle(`${BRAND_NAME} | Error`)
    .setDescription(description)
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();
}

function infoEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(0x212121)
    .setTitle(`${BRAND_NAME} | ${title}`)
    .setDescription(description ?? null)
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();
}

function ts(unixMs) {
  return `<t:${Math.floor((unixMs || Date.now()) / 1000)}:R>`;
}

module.exports = { baseEmbed, successEmbed, errorEmbed, infoEmbed, BRAND_COLOR, BRAND_NAME, ts };
