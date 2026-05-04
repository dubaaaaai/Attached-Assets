require('dotenv').config();
const { REST, Routes } = require('discord.js');
const { data } = require('./commands/guard');

const token = process.env.BOT_TOKEN;
const clientId = process.env.CLIENT_ID;

if (!token || !clientId) {
  console.error('[Deploy] ERROR: BOT_TOKEN and CLIENT_ID must be set in environment secrets.');
  process.exit(1);
}

const commands = [data.toJSON()];

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
  try {
    console.log('[Deploy] Registering slash commands globally...');
    const result = await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands }
    );
    console.log(`[Deploy] Successfully registered ${result.length} command(s).`);
    console.log('[Deploy] Note: Global commands may take up to 1 hour to appear in all servers.');
    console.log('[Deploy] Done!');
  } catch (err) {
    console.error('[Deploy] Failed to register commands:', err);
    process.exit(1);
  }
})();
