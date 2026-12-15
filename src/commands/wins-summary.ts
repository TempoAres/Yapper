import {
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
  type InteractionEditReplyOptions,
} from "discord.js";

import type { BotCommand } from "./command.js";
import { yapperColors } from "../presentation/colors.js";
import type {
  LeaderboardService,
  LeaderboardWinPage,
} from "../services/leaderboards/leaderboard-service.js";

const summaryScopes = ["daily", "weekly", "monthly"] as const;
type WinsSummaryScope = (typeof summaryScopes)[number];
export type WinsSummaryPages = Record<WinsSummaryScope, LeaderboardWinPage>;

const scopeLabels = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
const rankMarkers = ["🥇", "🥈", "🥉"] as const;

export function buildWinsSummaryResponse(
  pages: WinsSummaryPages,
): InteractionEditReplyOptions {
  const embed = new EmbedBuilder()
    .setColor(yapperColors.cyan)
    .setTitle("Leaderboard Wins Snapshot")
    .setDescription(
      "Top three members by completed XP leaderboard wins across each period.",
    )
    .addFields(
      summaryScopes.map((scope) => ({
        name: scopeLabels[scope],
        value: pages[scope].entries
          .slice(0, 3)
          .map((entry, index) =>
            `${rankMarkers[index]} <@${entry.userId}> • ${entry.wins.toLocaleString("en-US")} ${entry.wins === 1 ? "win" : "wins"}`,
          )
          .join("\n") || `No completed ${scope} leaderboard wins yet.`,
        inline: false,
      })),
    )
    .setFooter({ text: "Daily • Weekly • Monthly • Completed periods only" })
    .setTimestamp(pages.daily.generatedAt);

  return { embeds: [embed], allowedMentions: { parse: [] } };
}

export async function loadWinsSummaryPages(
  service: LeaderboardService,
  guildId: string,
  now = new Date(),
): Promise<WinsSummaryPages> {
  const [daily, weekly, monthly] = await Promise.all([
    service.getWinPage({ guildId, scope: "daily", page: 1, now }),
    service.getWinPage({ guildId, scope: "weekly", page: 1, now }),
    service.getWinPage({ guildId, scope: "monthly", page: 1, now }),
  ]);
  return { daily, weekly, monthly };
}

export const winsSummaryCommand: BotCommand = {
  data: new SlashCommandBuilder()
    .setName("winss")
    .setDescription(
      "Show the daily, weekly, and monthly top three leaderboard winners.",
    ),
  async execute(interaction, context) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "Wins summaries can only be used inside a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply();
    const pages = await loadWinsSummaryPages(
      context.leaderboardService,
      interaction.guildId,
    );
    await interaction.editReply(buildWinsSummaryResponse(pages));
  },
};
