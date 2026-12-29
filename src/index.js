'use strict';

const { Client, Events, GatewayIntentBits } = require('discord.js');
const { definition, handle } = require('./commands');
const { SellerApi } = require('./seller');

const { DISCORD_TOKEN, SELLER_API_URL, SELLER_KEY, GUILD_ID, STAFF_ROLE_ID } = process.env;
for (const [name, value] of Object.entries({ DISCORD_TOKEN, SELLER_API_URL, SELLER_KEY, GUILD_ID, STAFF_ROLE_ID })) {
  if (!value) {
    console.error(`Set ${name} in the .env file.`);
    process.exit(1);
  }
}

const api = new SellerApi(SELLER_API_URL, SELLER_KEY);
const bot = new Client({ intents: [GatewayIntentBits.Guilds] });

bot.once(Events.ClientReady, async (ready) => {
  await ready.application.commands.set([definition], GUILD_ID); // only in your own server
  console.log(`Ready as ${ready.user.tag}`);
});
bot.on(Events.InteractionCreate, (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'license') return;
  handle(interaction, api, { guildId: GUILD_ID, staffRoleId: STAFF_ROLE_ID }).catch((error) => console.error(error.message));
});
bot.login(DISCORD_TOKEN).catch((error) => {
  console.error(`Could not sign in to Discord: ${error.message}`);
  process.exit(1);
});
