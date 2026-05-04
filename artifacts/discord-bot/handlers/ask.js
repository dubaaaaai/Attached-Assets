const { EmbedBuilder } = require('discord.js');
const fetch = require('node-fetch');
const { BRAND_COLOR, BRAND_NAME } = require('../utils/embeds');

const SYSTEM_PROMPT =
  'You are a helpful assistant for Course Hub, a Discord server that sells a GFX Design course for $400 and a Bot Development course for $1,000. Answer questions clearly and concisely. If someone asks about the courses, explain what they offer and how to purchase them. Never break character.';

const PREFIX = '-ask';

function errorEmbed(description) {
  return new EmbedBuilder()
    .setColor(0xB71C1C)
    .setTitle(`${BRAND_NAME} - AI Answer`)
    .setDescription(description)
    .setFooter({ text: BRAND_NAME })
    .setTimestamp();
}

async function handleAskMessage(message) {
  if (message.author.bot) return;
  if (!message.content.toLowerCase().startsWith(PREFIX)) return;

  const userQuestion = message.content.slice(PREFIX.length).trim();

  // No question provided
  if (!userQuestion) {
    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} - AI Answer`)
      .setDescription('Please provide a question after `-ask`')
      .setFooter({ text: BRAND_NAME })
      .setTimestamp();
    return message.channel.send({ embeds: [embed] });
  }

  // Show typing indicator while processing
  await message.channel.sendTyping();

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.3-8b-instruct:free',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userQuestion }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('[Ask] OpenRouter API error:', data);
      return message.channel.send({ embeds: [errorEmbed('Something went wrong. Please try again later.')] });
    }

    const answer = data.choices?.[0]?.message?.content;
    if (!answer) {
      console.error('[Ask] Empty response from OpenRouter:', data);
      return message.channel.send({ embeds: [errorEmbed('Something went wrong. Please try again later.')] });
    }

    // Truncate to Discord embed field limit (1024 chars)
    const truncatedQuestion = userQuestion.length > 1024 ? userQuestion.slice(0, 1021) + '...' : userQuestion;
    const truncatedAnswer = answer.length > 1024 ? answer.slice(0, 1021) + '...' : answer;

    const embed = new EmbedBuilder()
      .setColor(BRAND_COLOR)
      .setTitle(`${BRAND_NAME} - AI Answer`)
      .addFields(
        { name: 'Question', value: truncatedQuestion },
        { name: 'Answer', value: truncatedAnswer }
      )
      .setFooter({ text: `${BRAND_NAME} • Powered by Llama 3.3` })
      .setTimestamp();

    return message.channel.send({ embeds: [embed] });

  } catch (err) {
    console.error('[Ask] Error calling OpenRouter API:', err);
    return message.channel.send({ embeds: [errorEmbed('Something went wrong. Please try again later.')] });
  }
}

module.exports = { handleAskMessage };
