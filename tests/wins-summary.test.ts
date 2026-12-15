import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MessageFlags } from "discord.js";

import {
  buildWinsSummaryResponse,
  loadWinsSummaryPages,
  winsSummaryCommand,
} from "../src/commands/wins-summary.js";
import { commandsByName } from "../src/commands/index.js";
import type { BotCommand, CommandContext } from "../src/commands/command.js";
import type { LeaderboardService, LeaderboardWinPage } from "../src/services/leaderboards/leaderboard-service.js";

function page(scope: "daily" | "weekly" | "monthly"): LeaderboardWinPage {
  return {
    scope, page: 1, pageSize: 10, totalPages: 1,
    participantCount: 4, visibleEntryCount: 4,
    entries: [1234, 2, 1, 1].map((wins, index) => ({
      rank: index + 1, userId: `user-${index + 1}`, wins, averageWinningXp: 500,
    })),
    timezone: "Europe/Berlin", generatedAt: new Date("2026-09-15T12:00:00Z"),
  };
}

describe("wins summary", () => {
  it("shows only the top three win totals in each period without pinging members", () => {
    const response = buildWinsSummaryResponse({ daily: page("daily"), weekly: page("weekly"), monthly: page("monthly") });
    const embed = response.embeds?.[0];
    assert.ok(embed && "toJSON" in embed);
    const json = embed.toJSON();
    assert.deepEqual(json.fields?.map((field) => field.name), ["Daily", "Weekly", "Monthly"]);
    for (const field of json.fields ?? []) {
      assert.equal(field.value, "🥇 <@user-1> • 1,234 wins\n🥈 <@user-2> • 2 wins\n🥉 <@user-3> • 1 win");
    }
    assert.match(json.footer?.text ?? "", /Completed periods only/);
    assert.deepEqual(response.allowedMentions, { parse: [] });
    assert.equal(response.components, undefined);
  });

  it("handles empty and partially populated periods", () => {
    const daily = { ...page("daily"), entries: [] };
    const weekly = { ...page("weekly"), entries: page("weekly").entries.slice(0, 1) };
    const response = buildWinsSummaryResponse({ daily, weekly, monthly: page("monthly") });
    const embed = response.embeds?.[0];
    assert.ok(embed && "toJSON" in embed);
    assert.equal(embed.toJSON().fields?.[0]?.value, "No completed daily leaderboard wins yet.");
    assert.equal(embed.toJSON().fields?.[1]?.value, "🥇 <@user-1> • 1,234 wins");
  });

  it("queries the first page of all three win periods with the same guild and instant", async () => {
    const calls: Parameters<LeaderboardService["getWinPage"]>[0][] = [];
    const service = { getWinPage: async (input: Parameters<LeaderboardService["getWinPage"]>[0]) => {
      calls.push(input);
      return page(input.scope as "daily");
    } } as LeaderboardService;
    const now = new Date("2026-09-15T12:00:00Z");
    await loadWinsSummaryPages(service, "guild", now);
    assert.deepEqual(calls, ["daily", "weekly", "monthly"].map((scope) => ({ guildId: "guild", scope, page: 1, now })));
  });

  it("registers /winss without options", () => {
    assert.equal(commandsByName.get("winss"), winsSummaryCommand);
    assert.deepEqual(winsSummaryCommand.data.toJSON().options, []);
  });

  it("rejects DMs without querying wins", async () => {
    let reply: unknown;
    await winsSummaryCommand.execute({ guildId: null, reply: async (value: unknown) => { reply = value; } } as unknown as Parameters<BotCommand["execute"]>[0], {} as CommandContext);
    assert.deepEqual(reply, { content: "Wins summaries can only be used inside a server.", flags: MessageFlags.Ephemeral });
  });
});
