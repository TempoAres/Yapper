import {
  EmbedBuilder,
  SlashCommandBuilder,
  type InteractionReplyOptions,
} from "discord.js";

import type { BotCommand } from "./command.js";
import { yapperColors } from "../presentation/colors.js";

const commandGroups = [
  {
    name: "Cooperative games",
    commands:
      "/games, /score, /game wordchain start, /game categories start, /game counting start, /game wordchain stop, /game categories stop, /game categories list, /game counting stop, /game higherlower start, /game higherlower stop, /game higherlower leaderboard",
  },
  {
    name: "Level leaderboard",
    commands: "/lb all, /lb daily, /lb weekly, /lb monthly, /lb yearly, /lbs",
  },
  { name: "XP leaderboard", commands: "/xplb, /oldxplb, /inactive" },
  {
    name: "Previous leaderboards",
    commands: "/last daily, /last weekly, /last monthly, /last yearly",
  },
  {
    name: "Activity records",
    commands: "/top daily, /top weekly, /top monthly, /top yearly",
  },
  {
    name: "Leaderboard wins",
    commands: "/wins daily, /wins weekly, /wins monthly, /wins yearly, /winss",
  },
  {
    name: "Reaction leaderboards",
    commands: "/react received, /react given",
  },
  {
    name: "Emoji leaderboards",
    commands:
      "/emoji all, /emoji daily, /emoji weekly, /emoji monthly, /emoji yearly",
  },
  { name: "Leaderboard resets", commands: "/reset info" },
  {
    name: "Reminders",
    commands: "/reminder set, /reminder list, /reminder cancel",
  },
  { name: "Personal progress", commands: "/rank, /xp info" },
  { name: "Level rewards", commands: "/rewards" },
  { name: "Glossary", commands: "/g abbreviation:<term>" },
  {
    name: "Other",
    commands:
      "/timestamp date:<date> time:<time>, /ping, /cmd, ?g <query>, ?calc <expression>, ?afk [reason]",
  },
] as const;

export function buildCommandGuideResponse(): InteractionReplyOptions {
  const embed = new EmbedBuilder()
    .setColor(yapperColors.violet)
    .setTitle("Yapper command guide")
    .addFields(
      commandGroups.map((group) => ({
        name: group.name,
        value: group.commands
          .split(", ")
          .map((command) => `\`${command}\``)
          .join(", "),
      })),
    );

  return { embeds: [embed] };
}

export const commandGuideCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("cmd")
    .setDescription("Show Yapper's user command guide."),
  async execute(interaction) {
    await interaction.reply(buildCommandGuideResponse());
  },
};
