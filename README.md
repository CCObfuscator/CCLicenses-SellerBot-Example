# CCLicenses store bot for Discord

A Discord bot for **your own team**: create, extend, reset and ban licenses from your server with commands.
It uses the Seller API.

If you want to add a license to a bot that you sell, see the
[licensed bot example](https://github.com/CCObfuscator/CCLicenses-DiscordBot-Example).

> **Run this bot only on a computer or server that you control.** It holds your seller key, which can create and
> delete licenses. Never give it to customers.

## Set it up

1. Create a bot in the [Discord Developer Portal](https://discord.com/developers/applications) and invite it to your server with the `bot` and `applications.commands` scopes.
2. In the CCLicenses console, open **Applications > Integration** and copy the seller key. Only the owner of the workspace can see it.
3. Copy `.env.example` to `.env` and fill it in.
4. Start it (Node.js 20 or newer):

```sh
npm install
npm start
```

5. In Discord, go to **Server Settings > Integrations**, choose the bot and allow `/license` for your staff role. The bot also checks the role by itself.

## Commands

| Command | What it does |
|---|---|
| `/license create days [level] [note] [customer]` | Creates a key. If you choose a customer, sends it to them by direct message |
| `/license info key` | State, user, end date and note |
| `/license extend key days` | Adds days to a license in use |
| `/license reset key` | Lets the customer move to another computer |
| `/license ban key [reason]` and `/license unban key` | Blocks or unblocks a license |

Only the person who writes the command sees the answer.

## Security

- `.env` holds your Discord token and seller key. It is in `.gitignore`: do not publish it, and do not send it to anyone.
- If you think the seller key was seen by someone, press **Rotate seller key** in the console. The old one stops working immediately.
- Each command sends its Discord identifier as `Idempotency-Key`. If the connection fails and the request is repeated, a second key is not created.
- To deliver keys after a payment, call `api.create()` from your payment webhook, only after checking the signature of the webhook, and use the order number as the request identifier.

## Files

| File | What it is |
|---|---|
| [`src/seller.js`](src/seller.js) | Client for the Seller API. You can use it in your store too |
| [`src/commands.js`](src/commands.js) | The commands |
| [`src/index.js`](src/index.js) | Connection with Discord |
| [`test/commands.test.js`](test/commands.test.js) | Tests that need neither Discord nor a license server: `npm test` |

## Other examples

[C#](https://github.com/CCObfuscator/CCLicenses-CSharp-Example) · [WPF](https://github.com/CCObfuscator/CCLicenses-WPF-Example) · [VB.NET](https://github.com/CCObfuscator/CCLicenses-VBNet-Example) · [C++](https://github.com/CCObfuscator/CCLicenses-Cpp-Example) · [Rust](https://github.com/CCObfuscator/CCLicenses-Rust-Example) · [Go](https://github.com/CCObfuscator/CCLicenses-Go-Example) · [Java and Minecraft plugins](https://github.com/CCObfuscator/CCLicenses-Java-Example) · [Python](https://github.com/CCObfuscator/CCLicenses-Python-Example) · [JavaScript (Node.js)](https://github.com/CCObfuscator/CCLicenses-JavaScript-Example) · [TypeScript](https://github.com/CCObfuscator/CCLicenses-TypeScript-Example) · [React (Electron)](https://github.com/CCObfuscator/CCLicenses-React-Example) · [Vue (Electron)](https://github.com/CCObfuscator/CCLicenses-Vue-Example) · [Unity](https://github.com/CCObfuscator/CCLicenses-Unity-Example) · [PHP](https://github.com/CCObfuscator/CCLicenses-PHP-Example) · [Ruby](https://github.com/CCObfuscator/CCLicenses-Ruby-Example) · [Perl](https://github.com/CCObfuscator/CCLicenses-Perl-Example) · [Lua](https://github.com/CCObfuscator/CCLicenses-Lua-Example) · [Discord bot that needs a license](https://github.com/CCObfuscator/CCLicenses-DiscordBot-Example)

## About

CCLicenses is part of **CCStudios**. We also make [CCObfuscator](https://ccobfuscator.com/), which protects Java, .NET, JavaScript and Windows programs.

License: [MIT](LICENSE). You can use this code in your own commercial programs.
