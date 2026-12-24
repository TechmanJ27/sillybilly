import type {
    AutocompleteInteraction,
    ChatInputCommandInteraction,
    Collection,
    SlashCommandBuilder,
} from "discord.js";

declare module 'j27-lib';

declare module 'discord.js' {
    interface Client {
        commands: Collection<string, Command>;
        cooldowns: Collection<string, Collection<string, number>>;
    }
}

type CommandData = Pick<SlashCommandBuilder, 'name' | 'description' | 'toJSON'>;

interface Command {
    data: CommandData;
    execute: (interaction: ChatInputCommandInteraction) => Promise<unknown>;
    autocomplete?: (interaction: AutocompleteInteraction) => Promise<unknown>;
    cooldown?: number;
}