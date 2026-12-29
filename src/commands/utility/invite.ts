import {type ChatInputCommandInteraction, SlashCommandBuilder} from "discord.js";

export default {
  data: new SlashCommandBuilder()
    .setName("invite")
    .setDescription("Invite Sillybilly to a server"),

  async execute(interaction: ChatInputCommandInteraction) {
    let inviteLink = `https://discord.com/oauth2/authorize?client_id=1551408953865539666&permissions=277028654081&scope=bot+applications.commands`
    if (interaction.inGuild()) {
      inviteLink += `&integration_type=0&guild_id=${interaction.commandGuildId}&disable_guild_select=true`;
    }
    await interaction.reply(inviteLink);
  }
}