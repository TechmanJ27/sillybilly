import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
	type ChatInputCommandInteraction,
	Client,
	Collection,
	GatewayIntentBits,
	Partials,
	SlashCommandBuilder,
	type User,
} from 'discord.js';
import 'dotenv/config';
import actionCmds from '../action-commands.json' with { type: 'json' };
import { ApplicationIntegrationType, InteractionContextType } from 'discord.js';
import { initializeDisabledCache } from './functions/commandCache.js';
import type {Command} from "./types.js";

interface ActionCommandConfig {
	name: string;
	description: string;
	responses: string[];
	selfResponse?: string;
	bot?: string;
}

const client = new Client({
	intents: [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMembers,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.DirectMessages,
		GatewayIntentBits.MessageContent,
		GatewayIntentBits.GuildVoiceStates,
	],
	partials: [Partials.Channel, Partials.Message],
});

client.commands = new Collection();
client.cooldowns = new Collection();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
	const commandsPath = path.join(foldersPath, folder);
	if (!fs.statSync(commandsPath).isDirectory()) continue;

	const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

	for (const file of commandFiles) {
		const filePath = path.join(commandsPath, file);
		const commandModule = await import(pathToFileURL(filePath).href);
		const command = commandModule.default?.default || commandModule.default || commandModule;

		if ('data' in command && 'execute' in command) {
			client.commands.set(command.data.name, command as Command);
		} else {
			console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
		}
	}
}

function pickRandom<T>(arr: T[]): T {
	if (arr.length === 0) {
		throw new Error('Cannot pick a random element from an empty array.');
	}
	return arr[Math.floor(Math.random() * arr.length)]!;
}

function format(str: string, user: User, target: User): string {
	return str.replace(/{user}/g, user.toString()).replace(/{target}/g, target.toString());
}

for (const cmd of actionCmds as ActionCommandConfig[]) {

	const commandData = new SlashCommandBuilder()
			.setName(cmd.name)
			.setDescription(cmd.description)
			.setIntegrationTypes([
				ApplicationIntegrationType.GuildInstall,
				ApplicationIntegrationType.UserInstall,
			])
			.setContexts([
				InteractionContextType.Guild,
				InteractionContextType.BotDM,
				InteractionContextType.PrivateChannel,
			])
			.addUserOption((option) =>
					option.setName('user').setDescription('Target user').setRequired(true)
			);


	client.commands.set(cmd.name, {
		data: commandData,
		execute: async (interaction: ChatInputCommandInteraction) => {
			await interaction.deferReply();
			const target = interaction.options.getUser('user', true);

			let raw: string;
			if (interaction.user.id === target.id) {
				raw = cmd.selfResponse || pickRandom(cmd.responses);
			} else if (target.id === interaction.client.user.id) {
				raw = cmd.bot || pickRandom(cmd.responses);
			} else {
				raw = pickRandom(cmd.responses);
			}

			return await interaction.editReply(format(raw, interaction.user, target));
		},
	});
}

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));

for (const file of eventFiles) {
	const filePath = path.join(eventsPath, file);
	const eventModule = await import(pathToFileURL(filePath).href);
	const event = eventModule.default?.default || eventModule.default || eventModule;

	if (event.once) {
		client.once(event.name, (...args) => event.execute(...args));
	} else {
		client.on(event.name, (...args) => event.execute(...args));
	}
}

initializeDisabledCache();

if (!process.env.DISCORD_BOT_TOKEN) {
	throw new Error('Missing TOKEN in environment variables.');
}

await client.login(process.env.DISCORD_BOT_TOKEN);

client.on('error', (error) => {
	console.error('A network or Discord API error occurred:', error);
});
