import { gamesCommand, gameCommand } from "./games.js";
import { scoreCommand } from "./score.js";
import { analyzeCommand } from "./analyze.js";
import type { BotCommand } from "./command.js";
import { commandGuideCommand } from "./command-guide.js";
import { emojiCommand } from "./emojis.js";
import { journalCommand } from "./journal.js";
import { glossaryCommand, glossaryLookupCommand } from "./glossary.js";
import {
  leaderboardCommand,
  lastLeaderboardCommand,
  topCommand,
  inactiveCommand,
  oldXpLeaderboardCommand,
  xpLeaderboardCommand,
} from "./leaderboard.js";
import { leaderboardSummaryCommand } from "./leaderboard-summary.js";
import { pingCommand } from "./ping.js";
import { pingReplyCommand } from "./ping-reply.js";
import { rankCommand } from "./rank.js";
import { reactionCommand } from "./reactions.js";
import { recentCommand } from "./recent.js";
import { reminderCommand } from "./reminder.js";
import { resetCommand } from "./reset.js";
import { rewardsCommand } from "./rewards.js";
import { timestampCommand } from "./timestamp.js";
import { winsCommand } from "./wins.js";
import { winsSummaryCommand } from "./wins-summary.js";
import { xpCommand } from "./xp.js";

export const commands: readonly BotCommand[] = [
  analyzeCommand,
  pingCommand,
  pingReplyCommand,
  gamesCommand,
  gameCommand,
  scoreCommand,
  commandGuideCommand,
  emojiCommand,
  glossaryCommand,
  glossaryLookupCommand,
  journalCommand,
  leaderboardCommand,
  lastLeaderboardCommand,
  leaderboardSummaryCommand,
  inactiveCommand,
  oldXpLeaderboardCommand,
  xpLeaderboardCommand,
  topCommand,
  recentCommand,
  rankCommand,
  reactionCommand,
  reminderCommand,
  resetCommand,
  rewardsCommand,
  timestampCommand,
  winsCommand,
  winsSummaryCommand,
  xpCommand,
];

export const commandsByName = new Map(
  commands.map((command) => [command.data.name, command] as const),
);
