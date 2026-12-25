import { REST, Routes, type RESTPutAPIApplicationCommandsResult } from 'discord.js';
import config from '../data/config.json' with { type: 'json' };
import actionCmds from '../action-commands.json' with { type: 'json' };
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ApplicationIntegrationType, InteractionContextType } from 'discord.js';
import 'dotenv/config';

const { clientId } = config;
const token = process.env.DISCORD_BOT_TOKEN;

if (!token) {
	throw new Error('Missing TOKEN in environment variables.');
}

const commands = [];
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Load standard slash commands from subfolders
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
	const commandsPath = path.join(foldersPath, folder);
	if (!fs.statSync(commandsPath).isDirectory()) continue;

	const commandFiles = fs
			.readdirSync(commandsPath)
			.filter((file) => file.endsWith('.js'));

	for (const file of commandFiles) {
		const filePath = path.join(commandsPath, file);
		const commandModule = await import(pathToFileURL(filePath).href);
		const command = commandModule.default?.default || commandModule.default || commandModule;

		if ('data' in command && 'execute' in command) {
			commands.push(command.data.toJSON());
		} else {
			console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
		}
	}
}

for (const cmd of actionCmds) {
	commands.push({
		name: cmd.name,
		type: 1,
		description: cmd.description,
		integration_types: [
			ApplicationIntegrationType.GuildInstall,
			ApplicationIntegrationType.UserInstall,
		],
		contexts: [
			InteractionContextType.Guild,
			InteractionContextType.BotDM,
			InteractionContextType.PrivateChannel,
		],
		options: [
			{
				name: 'user',
				description: cmd.optionDesc,
				type: 6,
				required: true,
			},
		],
	});
}

// 3. Deploy commands globally
const rest = new REST().setToken(token);

try {
	console.log(`Started refreshing ${commands.length} application (/) commands.`);

	const data = await rest.put(Routes.applicationCommands(clientId), {
		body: commands,
	}) as RESTPutAPIApplicationCommandsResult;

	console.log(`Successfully reloaded ${data.length!} application (/) commands.`);
} catch (error) {
	console.error('Failed to deploy commands:', error);
}