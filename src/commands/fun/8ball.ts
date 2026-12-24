import {type ChatInputCommandInteraction, InteractionContextType, SlashCommandBuilder} from "discord.js";

function pickRandom<T>(arr: T[]): T {
    const index: number = Math.floor(Math.random() * arr.length);
    if (arr[index] === undefined) {
        throw new Error(`Index ${index} is out of bounds for array of length ${arr.length}`);
    }
    return arr[index];
}

export default {
    /**
     * /8ball <question>
     * Send the magical all-seeing orb a strange query
     * @param question - The question to ask the 8ball
     **/
    data: new SlashCommandBuilder()
        .setName("8ball")
        .setDescription('Send the magical all-seeing orb a strange query')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
        .addStringOption(option =>
            option
                .setName("question")
                .setDescription('What a thoughtful question! ^^')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        const answers = ['Yes', 'No', 'Perhaps', 'Unclear', 'Come back later :3', 'Maybe~', 'No shot'];
        await interaction.reply(`🎱 ${pickRandom(answers)}`);
    }
}