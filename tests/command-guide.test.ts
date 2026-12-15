import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildCommandGuideResponse,
  commandGuideCommand,
} from "../src/commands/command-guide.js";

describe("command guide", () => {
  it("lists user-facing commands by category without descriptions", () => {
    const response = buildCommandGuideResponse();
    const embed = response.embeds?.[0];

    assert.ok(embed && "toJSON" in embed);
    const json = embed.toJSON();
    assert.equal(json.title, "Yapper command guide");
    assert.equal(json.description, undefined);
    assert.deepEqual(
      json.fields?.map((field) => field.name),
      [
        "Cooperative games",
        "Level leaderboard",
        "XP leaderboard",
        "Previous leaderboards",
        "Activity records",
        "Leaderboard wins",
        "Reaction leaderboards",
        "Emoji leaderboards",
        "Leaderboard resets",
        "Reminders",
        "Personal progress",
        "Level rewards",
        "Glossary",
        "Other",
      ],
    );
    assert.match(json.fields?.[0]?.value ?? "", /`\/games`/);
    assert.match(json.fields?.[1]?.value ?? "", /`\/lb all`/);
    assert.match(json.fields?.[1]?.value ?? "", /`\/lb daily`/);
    assert.match(json.fields?.[1]?.value ?? "", /`\/lbs`/);
    assert.match(json.fields?.[2]?.value ?? "", /`\/xplb`/);
    assert.match(json.fields?.[3]?.value ?? "", /`\/last monthly`/);
    assert.match(json.fields?.[5]?.value ?? "", /`\/wins weekly`/);
    assert.match(json.fields?.[5]?.value ?? "", /`\/wins daily`/);
    assert.match(json.fields?.[5]?.value ?? "", /`\/winss`/);
    assert.match(json.fields?.[8]?.value ?? "", /`\/reset info`/);
    assert.match(json.fields?.[9]?.value ?? "", /`\/reminder set`/);
    const glossary = json.fields?.find((field) => field.name === "Glossary");
    assert.match(glossary?.value ?? "", /`\/g abbreviation:<term>`/);
    const other = json.fields?.find((field) => field.name === "Other");
    assert.match(other?.value ?? "", /`\?g <query>`/);
    assert.match(other?.value ?? "", /`\?calc <expression>`/);
    assert.match(other?.value ?? "", /`\?afk \[reason\]`/);
    assert.doesNotMatch(
      json.fields?.map((field) => field.value).join("\n") ?? "",
      /administrator|moderator|sync-all/,
    );
  });

  it("registers the public /cmd command", () => {
    assert.equal(commandGuideCommand.data.toJSON().name, "cmd");
  });
});
