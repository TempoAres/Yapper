import { Events, MessageType, type Client, type Guild, type Message } from "discord.js";

import type { PingReplyService } from "../services/ping-replies.js";

function formatPingReply(text: string, guild: Guild): string {
  // Leave Discord's existing custom emoji markup intact.
  const expanded = text.replace(
    /<a?:\w{2,32}:\d{17,20}>|:(\w{2,32}):/gu,
    (token: string, name: string | undefined) => {
      if (!name) return token;
      if (name === "smirk") return "😏";
      const emoji = guild.emojis.cache.find((candidate) => candidate.name === name);
      return emoji?.toString() ?? (name === "clean_dance" ? "🧹💃" : token);
    },
  );
  return expanded.length <= 2_000 ? expanded : text;
}

export async function handlePingReply(
  message: Message,
  service: Pick<PingReplyService, "pickReply">,
): Promise<boolean> {
  if (
    !message.inGuild() ||
    message.author.bot ||
    message.webhookId !== null ||
    message.system ||
    (message.type !== MessageType.Default && message.type !== MessageType.Reply)
  ) {
    return false;
  }

  // Discord also includes the author of a replied-to message in mentions.users.
  const botId = message.client.user.id;
  if (!message.mentions.users.has(botId) || !message.mentions.parsedUsers.has(botId)) {
    return false;
  }

  const text = await service.pickReply(message.guildId);
  await message.reply({
    content: formatPingReply(text, message.guild),
    allowedMentions: { parse: [], repliedUser: false },
  });
  return true;
}

export function registerPingReplyListener(client: Client, service: PingReplyService): void {
  client.on(Events.MessageCreate, (message) => {
    void handlePingReply(message, service).catch((error: unknown) => {
      console.error(
        `Could not reply to a ping in guild ${message.guildId}, message ${message.id}:`,
        error,
      );
    });
  });
}
