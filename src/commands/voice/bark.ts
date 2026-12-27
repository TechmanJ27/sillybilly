import {
  type ChatInputCommandInteraction,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  joinVoiceChannel,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import path from 'node:path';

export default {
  data: new SlashCommandBuilder()
      .setName('barkjoin')
      .setDescription('Join the current voice channel and bark')
      .setContexts(InteractionContextType.Guild),

  async execute(interaction: ChatInputCommandInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (!interaction.inCachedGuild()) {
      return await interaction.editReply('This command can only be used in a server.');
    }

    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return await interaction.editReply('You must be in a voice channel to use this command.');
    }

    if (!voiceChannel.joinable) {
      return await interaction.editReply('I do not have permission to join your voice channel.');
    }

    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: interaction.guild.id,
      adapterCreator: interaction.guild.voiceAdapterCreator,
    });

    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 5_000);

      const player = createAudioPlayer();
      const filePath = path.join(process.cwd(), 'data', 'voice', 'bark.mp3');
      const resource = createAudioResource(filePath);

      connection.subscribe(player);
      player.play(resource);

      player.on(AudioPlayerStatus.Idle, () => {
        connection.destroy();
      });

      player.on('error', (error) => {
        console.error('Audio player error:', error);
        connection.destroy();
      });

      await interaction.editReply('Bark!');
    } catch (error) {
      console.error('Voice connection error:', error);
      connection.destroy();
      await interaction.editReply('Failed to join or play audio in the voice channel.');
    }
  },
};
