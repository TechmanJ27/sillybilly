import fs from 'node:fs';
import path from 'node:path';
import {
	type ChatInputCommandInteraction,
	Client,
	Collection,
	GatewayIntentBits,
	Partials,
	SlashCommandBuilder, type User
} from 'discord.js';
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import {initializeDisabledCache} from "./functions/commandCache.js";

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent], partials: [Partials.Channel, Partials.Message] });

client.commands = new Collection();
client.cooldowns = new Collection();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
	if (folder === '.DS_Store') continue;
	const commandsPath = path.join(foldersPath, folder);
	const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));
	for (const file of commandFiles) {
		const filePath = path.join(commandsPath, file);
		const commandModule = await import(filePath);
		let command = commandModule.default || commandModule;
		if (command.default) {
			command = command.default;
		}
		if ('data' in command && 'execute' in command) {
			client.commands.set(command.data.name, command);
		} else {
			console.log(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
		}
	}
}

function pickRandom<T>(arr: T[]): T {
	const index: number = Math.floor(Math.random() * arr.length);
	if (arr[index] === undefined) {
		throw new Error(`Index ${index} is out of bounds for array of length ${arr.length}`);
	}
	return arr[index];
}

function format(str: string, user: User, target: User) {
	return str.replace(/{user}/g, user.toString()).replace(/{target}/g, target.toString());
}

const actionCmdJson = await import("./action-commands.json", {with: {type: 'json'}});
const actionCmds = actionCmdJson.default;

for (const cmd of actionCmds) {
	const commandData = new SlashCommandBuilder()
		.setName(cmd.name)
		.setDescription(cmd.description)
		.addUserOption(option =>
			option.setName('user').setDescription('Target user').setRequired(true)
		);

	client.commands.set(cmd.name, {
		data: commandData,
		execute: async (interaction: ChatInputCommandInteraction) => {
			await interaction.deferReply();
			const target = interaction.options.getUser('user');
			if (!target) return;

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
	const eventModule = await import(filePath);
	let event = eventModule.default || eventModule;
	if (event.default) {
		event = event.default;
	}

	if (event.once) {
		client.once(event.name, (...args) => event.execute(...args));
	} else {
		client.on(event.name, (...args) => event.execute(...args));
	}
}

initializeDisabledCache();

client.login(process.env.TOKEN);

client.on('error', (error) => {
	console.error('A network or Discord API error occurred:', error);
});
