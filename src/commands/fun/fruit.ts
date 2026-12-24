import {type ChatInputCommandInteraction, InteractionContextType, MessageFlags, SlashCommandBuilder} from "discord.js";

function pickRandom<T>(arr: T[]): T {
    const index: number = Math.floor(Math.random() * arr.length);
    if (arr[index] === undefined) {
        throw new Error(`Index ${index} is out of bounds for array of length ${arr.length}`);
    }
    return arr[index];
}

export default {
    /**
     * /fruit <fruit>
     * Fruit somebody
     * @param fruis - The fruit to fruit somebody with
     **/
    data: new SlashCommandBuilder()
        .setName("fruit")
        .setDescription('Fruit somebody')
        .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel)
        .addStringOption(option =>
            option
                .setName("fruit")
                .setDescription('The fruit to fruit somebody with')
                .setRequired(true)
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        const fruit = interaction.options.getString("fruit")?.toLowerCase();
        if (!fruit) return;
        const fruits = [
            'avocado', 'lemon', 'tomato',
            'apple', 'banana', 'orange', 'grape', 'strawberry', 'watermelon',
            'pineapple', 'cherry', 'peach', 'pear', 'mango', 'kiwi',
            'blueberry', 'coconut', 'melon', 'green apple', 'olive'
        ];
        const fruitEmojis = [
            '🥑', '🍋', '🍅',
            '🍎', '🍌', '🍊', '🍇', '🍓', '🍉',
            '🍍', '🍒', '🍑', '🍐', '🥭', '🥝',
            '🫐', '🥥', '🍈', '🍏', '🫒'
        ];
        if (!fruits.includes(fruit)) return interaction.reply({content: `${fruit} is not a valid fruit`, flags: MessageFlags.Ephemeral});
        const answers = [`${interaction.user} casts ${fruit}!`];
        await interaction.reply(pickRandom(answers));
        await interaction.followUp(fruitEmojis[fruits.indexOf(fruit)]!);
    }
}