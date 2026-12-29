'use strict';

// Runs the commands against a small fake Seller API, without Discord. npm test
const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const { definition, handle } = require('../src/commands');
const { SellerApi } = require('../src/seller');

const access = { guildId: 'guild', staffRoleId: 'staff' };

function interaction(subcommand, options = {}, { roles = ['staff'], guildId = 'guild' } = {}) {
  const replies = [];
  return {
    replies,
    id: '1234567890',
    guildId,
    user: { username: 'tester' },
    member: { roles: { cache: new Set(roles) } },
    options: { getSubcommand: () => subcommand, getString: (name) => options[name] ?? null, getInteger: (name) => options[name] ?? null, getUser: (name) => options[name] ?? null },
    deferReply: async () => {},
    editReply: async (message) => replies.push(message.content ?? message),
    reply: async (message) => replies.push(message.content),
  };
}

async function withServer(answer, run) {
  const requests = [];
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      const data = JSON.parse(body);
      requests.push({ ...data, id: request.headers['idempotency-key'], key_header: request.headers['x-seller-key'] });
      const [status, result] = answer(data);
      response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(new SellerApi(`http://127.0.0.1:${server.address().port}/`, 'a'.repeat(32)), requests);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('the command definition is valid', () => assert.equal(definition.toJSON().options.length, 6));

test('people without the staff role, or in another server, are refused', () => withServer(() => [200, { success: true }], async (api, requests) => {
  for (const wrong of [{ roles: [] }, { guildId: 'other' }]) {
    const command = interaction('create', { days: 30 }, wrong);
    await handle(command, api, access);
    assert.match(command.replies[0], /cannot use/);
  }
  assert.equal(requests.length, 0);
}));

test('create sends the key to the customer and is safe to repeat', () => withServer(() => [200, { success: true, key: 'CC-TEST' }], async (api, requests) => {
  const messages = [];
  const customer = { send: async (text) => messages.push(text), toString: () => '<@1>' };
  const command = interaction('create', { days: 30, customer });
  await handle(command, api, access);
  assert.match(messages[0], /CC-TEST/);
  assert.doesNotMatch(command.replies[0], /CC-TEST/);
  assert.equal(requests[0].id, command.id);
}));

test('a rejected operation shows the reason and never the seller key', () => withServer(() => [404, { success: false, message: 'License not found in this application.' }], async (api) => {
  const command = interaction('ban', { key: 'CC-NOPE' });
  await handle(command, api, access);
  assert.equal(command.replies[0], 'License not found in this application.');
}));
