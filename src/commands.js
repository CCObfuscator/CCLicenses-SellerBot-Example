'use strict';

const { MessageFlags, SlashCommandBuilder } = require('discord.js');
const { SellerError } = require('./seller');

const keyOption = (option) => option.setName('key').setDescription('License key').setRequired(true).setMaxLength(70);
const daysOption = (option) => option.setName('days').setDescription('Number of days').setRequired(true).setMinValue(1).setMaxValue(3650);

const definition = new SlashCommandBuilder()
  .setName('license')
  .setDescription('Create and manage licenses')
  .setDefaultMemberPermissions(0n) // hidden until an administrator allows it; the role is checked too
  .addSubcommand((sub) => sub.setName('create').setDescription('Creates a key').addIntegerOption(daysOption)
    .addIntegerOption((option) => option.setName('level').setDescription('Subscription level (1 by default)').setMinValue(1).setMaxValue(100))
    .addStringOption((option) => option.setName('note').setDescription('Order or customer reference').setMaxLength(60))
    .addUserOption((option) => option.setName('customer').setDescription('Sends the key to this person by direct message')))
  .addSubcommand((sub) => sub.setName('info').setDescription('Shows the state of a key').addStringOption(keyOption))
  .addSubcommand((sub) => sub.setName('extend').setDescription('Adds days to a license in use').addStringOption(keyOption).addIntegerOption(daysOption))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Lets the customer move to another computer').addStringOption(keyOption))
  .addSubcommand((sub) => sub.setName('ban').setDescription('Blocks a license').addStringOption(keyOption)
    .addStringOption((option) => option.setName('reason').setDescription('Reason').setMaxLength(90)))
  .addSubcommand((sub) => sub.setName('unban').setDescription('Removes the block').addStringOption(keyOption));

const date = (seconds) => (seconds ? `<t:${Math.floor(Number(seconds))}:f>` : 'not started');

const actions = {
  async create(interaction, api) {
    const days = interaction.options.getInteger('days');
    const customer = interaction.options.getUser('customer');
    const key = await api.create({ days, level: interaction.options.getInteger('level') ?? 1, note: interaction.options.getString('note') ?? `Created by ${interaction.user.username}` }, interaction.id);
    if (!customer) return `Key for ${days} day(s): ||\`${key}\`||`;
    try {
      await customer.send(`Here is your license key. Keep it private:\n\`${key}\``);
      return `Key created and sent to ${customer}.`;
    } catch {
      return `Key created, but ${customer} does not accept direct messages. Send it to them yourself: ||\`${key}\`||`;
    }
  },
  async info(interaction, api) {
    const data = await api.info(interaction.options.getString('key'));
    return [`**State:** ${data.status}${data.banned ? ` (${data.banned})` : ''}${data.paused ? ', paused' : ''}`, `**User:** ${data.usedby ? `\`${data.usedby}\`` : 'nobody yet'}`, `**Level:** ${data.level}`, `**Ends:** ${date(data.access_expiry)}`, `**Note:** ${data.note ?? 'none'}`].join('\n');
  },
  async extend(interaction, api) {
    const ends = await api.extend(interaction.options.getString('key'), interaction.options.getInteger('days'), interaction.id);
    return `Done. The license now ends ${date(ends / 1000)}.`;
  },
  async reset(interaction, api) {
    await api.resetDevice(interaction.options.getString('key'), interaction.id);
    return 'Done. The license will be linked to the next computer that uses it.';
  },
  async ban(interaction, api) {
    await api.ban(interaction.options.getString('key'), interaction.options.getString('reason') ?? 'Banned by staff', interaction.id);
    return 'License banned. The program stops at its next check.';
  },
  async unban(interaction, api) {
    await api.unban(interaction.options.getString('key'), interaction.id);
    return 'License unbanned.';
  },
};

async function handle(interaction, api, { guildId, staffRoleId }) {
  // Discord permissions can be changed by mistake, so the role is always checked here as well.
  if (interaction.guildId !== guildId || !interaction.member.roles.cache.has(staffRoleId)) {
    return interaction.reply({ content: 'You cannot use this command.', flags: MessageFlags.Ephemeral });
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // only the staff member sees the answer
  try {
    return await interaction.editReply({ content: await actions[interaction.options.getSubcommand()](interaction, api), allowedMentions: { parse: [] } });
  } catch (error) {
    if (!(error instanceof SellerError)) console.error(error.message);
    return interaction.editReply(error instanceof SellerError ? error.message : 'The license server could not be reached. Try again in a moment.');
  }
}

module.exports = { definition, handle };
