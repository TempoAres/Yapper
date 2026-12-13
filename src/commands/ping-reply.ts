import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";

import { MAX_PING_REPLY_LENGTH } from "../services/ping-replies.js";
import type { BotCommand } from "./command.js";

export const pingReplyCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("pingreply")
    .setDescription("Manage what Yapper says when mentioned in this server.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Add a random reply for @Yapper mentions.")
        .addStringOption((option) =>
          option
            .setName("text")
            .setDescription("What Yapper should say.")
            .setMinLength(1)
            .setMaxLength(MAX_PING_REPLY_LENGTH)
            .setRequired(true),
        ),
    ),

  async execute(interaction, context) {
    if (
      !interaction.guildId ||
      !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
    ) {
      await interaction.reply({
        content: "This command is restricted to server administrators.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const text = interaction.options.getString("text", true);
    try {
      const added = await context.pingReplyService.addReply(
        interaction.guildId,
        text,
        interaction.user.id,
      );
      await interaction.editReply(
        added ? "Added a new ping reply for this server!" : "That reply is already in rotation.",
      );
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      await interaction.editReply(error.message);
    }
  },
};
