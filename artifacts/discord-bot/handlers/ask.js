const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, MessageFlags } = require('discord.js');
const { BRAND_COLOR, BRAND_NAME, CV2 } = require('../utils/embeds');

const SYSTEM_PROMPT =
  'You are a helpful assistant for Course Hub, a Discord server that sells a GFX Design course for $400 and a Bot Development course for $1,000. Answer questions clearly and concisely. If someone asks about the courses, explain what they offer and how to purchase them. Never break character.';

const PREFIX = '-ask';

const MODELS = [
  'google/gemma-3-12b-it:free',
  'google/gemma-3-4b-it:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'meta-llama/llama-3.3-70b-instruct:free',
];

function _sep()    { return new SeparatorBuilder(); }
function _footer() { return new TextDisplayBuilder().setContent(`-# ${BRAND_NAME} • Powered by AI`); }

function buildReply(question, answer) {
  return new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | AI Answer`))
    .addSeparatorComponents(_sep())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Question**\n${question}`))
    .addSeparatorComponents(_sep())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Answer**\n${answer}`))
    .addSeparatorComponents(_sep())
    .addTextDisplayComponents(_footer());
}

function buildError(description) {
  return new ContainerBuilder()
    .setAccentColor(0xB71C1C)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${BRAND_NAME} | AI Answer`))
    .addSeparatorComponents(_sep())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(description))
    .addSeparatorComponents(_sep())
    .addTextDisplayComponents(_footer());
}

async function callOpenRouter(question) {
  for (const model of MODELS) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: question }
          ]
        })
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        console.warn(`[Ask] Model ${model} failed:`, data.error?.message ?? 'unknown error');
        continue;
      }

      const answer = data.choices?.[0]?.message?.content;
      if (!answer) {
        console.warn(`[Ask] Model ${model} returned empty response`);
        continue;
      }

      return answer;
    } catch (err) {
      console.warn(`[Ask] Model ${model} threw:`, err.message);
    }
  }
  return null;
}

async function handleAskMessage(message) {
  if (message.author.bot) return;
  if (!message.content.toLowerCase().startsWith(PREFIX)) return;

  const userQuestion = message.content.slice(PREFIX.length).trim();

  if (!userQuestion) {
    return message.channel.send({
      components: [buildError('Please provide a question after `-ask`')],
      flags: CV2
    });
  }

  await message.channel.sendTyping();

  const truncQ = userQuestion.length > 1024 ? userQuestion.slice(0, 1021) + '...' : userQuestion;

  const answer = await callOpenRouter(userQuestion);

  if (!answer) {
    console.error('[Ask] All models failed or returned empty responses.');
    return message.channel.send({
      components: [buildError('Something went wrong. Please try again later.')],
      flags: CV2
    });
  }

  const truncA = answer.length > 2000 ? answer.slice(0, 1997) + '...' : answer;

  return message.channel.send({
    components: [buildReply(truncQ, truncA)],
    flags: CV2
  });
}

module.exports = { handleAskMessage };
