import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  Collection,
  MessageFlags,
  MessageType,
  PermissionFlagsBits,
  PermissionsBitField,
  type ChatInputCommandInteraction,
  type Message,
  type MessageReplyOptions,
} from "discord.js";
import type { Pool } from "pg";

import { handlePingReply } from "../src/bot/ping-reply-listener.js";
import type { CommandContext } from "../src/commands/command.js";
import { commandsByName } from "../src/commands/index.js";
import { pingReplyCommand } from "../src/commands/ping-reply.js";
import { PostgresPingReplyService } from "../src/database/ping-reply-service.js";
import {
  DEFAULT_PING_REPLIES,
  MAX_PING_REPLY_LENGTH,
} from "../src/services/ping-replies.js";

const botId = "1534529857285787771";
const dance = "<a:clean_dance:123456789012345678>";

function messageFixture() {
  const sent: MessageReplyOptions[] = [];
  const message = {
    inGuild: () => true,
    guildId: "guild",
    guild: { emojis: { cache: new Collection([
      ["dance", { name: "clean_dance", toString: () => dance }],
    ]) } },
    author: { bot: false },
    type: MessageType.Default,
    system: false,
    webhookId: null as string | null,
    client: { user: { id: botId } },
    mentions: { users: new Set([botId]), parsedUsers: new Set([botId]) },
    reply: async (options: MessageReplyOptions) => { sent.push(options); },
  };
  const handle = (text: string) => handlePingReply(message as unknown as Message, {
    async pickReply(guildId) {
      assert.equal(guildId, "guild");
      return text;
    },
  });
  return { message, handle, sent };
}

describe("Yapper mentions", () => {
  it("replies once to a direct mention without pinging anyone", async () => {
    const { message, handle, sent } = messageFixture();
    message.type = MessageType.Reply;
    const content = "hi @everyone <@123456789012345678>";
    assert.equal(await handle(content), true);
    assert.deepEqual(sent, [{
      content,
      allowedMentions: { parse: [], repliedUser: false },
    }]);
  });

  it("skips implicit replies, mass mentions, bots, webhooks, system messages and DMs", async () => {
    for (const change of [
      { type: MessageType.Reply, mentions: { users: new Set([botId]), parsedUsers: new Set() } },
      { mentions: { users: new Set(), parsedUsers: new Set() } },
      { author: { bot: true } },
      { webhookId: "webhook" },
      { system: true },
      { type: MessageType.ChannelPinnedMessage },
      { inGuild: () => false },
    ]) {
      const { message, sent } = messageFixture();
      Object.assign(message, change);
      assert.equal(await handlePingReply(message as unknown as Message, {
        pickReply: async () => assert.fail("Should not load replies"),
      }), false);
      assert.deepEqual(sent, []);
    }
  });

  it("renders server and standard emoji, preserving markup and falling back if needed", async () => {
    const { message, handle, sent } = messageFixture();
    await handle(`:clean_dance: :smirk: ${dance}`);
    message.guild.emojis.cache.clear();
    await handle(":clean_dance:");
    assert.deepEqual(sent.map((entry) => entry.content), [`${dance} 😏 ${dance}`, "🧹💃"]);
  });

  it("includes the four requested greetings among 50 distinct replies", () => {
    assert.equal(DEFAULT_PING_REPLIES.length, 50);
    assert.equal(new Set(DEFAULT_PING_REPLIES).size, 50);
    assert.deepEqual(DEFAULT_PING_REPLIES.slice(0, 4), [
      "We need to clean the brain from time to time :clean_dance:",
      "hello handsome :smirk:",
      "At your service!",
      "it's so joever",
    ]);
  });

  it("mixes in custom text and avoids immediate repeats independently per guild", async () => {
    const pool = { query: async () => ({ rows: [{ reply: "Hi!" }] }) } as unknown as Pool;
    const service = new PostgresPingReplyService(pool, () => 0.9999);
    assert.equal(await service.pickReply("one"), "Hi!");
    assert.equal(await service.pickReply("two"), "Hi!");
    assert.ok(DEFAULT_PING_REPLIES.includes(await service.pickReply("one")));
  });

  it("rejects empty, long and built-in replies before writing to PostgreSQL", async () => {
    const service = new PostgresPingReplyService({} as Pool);
    for (const text of ["   ", "a".repeat(MAX_PING_REPLY_LENGTH + 1)]) {
      await assert.rejects(service.addReply("guild", text, "admin"), RangeError);
    }
    assert.equal(await service.addReply("guild", " At your service! ", "admin"), false);
  });
});

function commandFixture() {
  const saved: string[][] = [];
  const replies: { flags: number }[] = [];
  const edits: string[] = [];
  const interaction = {
    guildId: "guild" as string | null,
    user: { id: "admin" },
    memberPermissions: new PermissionsBitField(PermissionFlagsBits.Administrator),
    options: { getString: () => "Hi there!" },
    reply: async (reply: { flags: number }) => { replies.push(reply); },
    deferReply: async (reply: { flags: number }) => { replies.push(reply); },
    editReply: async (reply: string) => { edits.push(reply); },
  };
  const context = {
    pingReplyService: {
      addReply: async (...args: string[]) => { saved.push(args); return true; },
    },
  };
  const execute = () => pingReplyCommand.execute(
    interaction as unknown as ChatInputCommandInteraction,
    context as unknown as CommandContext,
  );
  return { interaction, saved, replies, edits, execute };
}

describe("/pingreply add", () => {
  it("registers an administrator-only server command", () => {
    assert.equal(commandsByName.get("pingreply"), pingReplyCommand);
    const data = pingReplyCommand.data.toJSON();
    assert.equal(data.dm_permission, false);
    assert.equal(data.default_member_permissions, PermissionFlagsBits.Administrator.toString());
    const add = data.options?.[0];
    assert.equal(add?.name, "add");
    assert.ok(add && "options" in add);
    assert.equal(add.options?.[0]?.name, "text");
  });

  it("checks admin permission at runtime and rejects DMs", async () => {
    for (const change of [
      { memberPermissions: new PermissionsBitField(PermissionFlagsBits.ManageGuild) },
      { guildId: null },
    ]) {
      const test = commandFixture();
      Object.assign(test.interaction, change);
      await test.execute();
      assert.equal(test.replies[0]?.flags, MessageFlags.Ephemeral);
      assert.deepEqual(test.saved, []);
    }
  });

  it("saves the text with its guild and author and confirms privately", async () => {
    const test = commandFixture();
    await test.execute();
    assert.deepEqual(test.saved, [["guild", "Hi there!", "admin"]]);
    assert.equal(test.replies[0]?.flags, MessageFlags.Ephemeral);
    assert.match(test.edits[0]!, /Added/);
  });
});
