import type { Pool } from "pg";

import {
  DEFAULT_PING_REPLIES,
  MAX_PING_REPLY_LENGTH,
  type PingReplyService,
} from "../services/ping-replies.js";

export class PostgresPingReplyService implements PingReplyService {
  private readonly lastReply = new Map<string, string>();

  constructor(
    private readonly pool: Pick<Pool, "query">,
    private readonly random = Math.random,
  ) {}

  async addReply(guildId: string, text: string, actorId: string): Promise<boolean> {
    const reply = text.trim();
    if (!reply || reply.length > MAX_PING_REPLY_LENGTH) {
      throw new RangeError(`Replies must contain 1–${MAX_PING_REPLY_LENGTH} characters.`);
    }
    if (DEFAULT_PING_REPLIES.includes(reply)) return false;

    await this.pool.query(
      "INSERT INTO guild_settings (guild_id) VALUES ($1) ON CONFLICT DO NOTHING",
      [guildId],
    );
    const result = await this.pool.query(
      `INSERT INTO ping_replies (guild_id, reply, created_by)
       VALUES ($1, $2, $3) ON CONFLICT (guild_id, reply) DO NOTHING`,
      [guildId, reply, actorId],
    );
    return result.rowCount === 1;
  }

  async pickReply(guildId: string): Promise<string> {
    const { rows } = await this.pool.query<{ reply: string }>(
      "SELECT reply FROM ping_replies WHERE guild_id = $1",
      [guildId],
    );
    const last = this.lastReply.get(guildId);
    const choices = [...DEFAULT_PING_REPLIES, ...rows.map((row) => row.reply)]
      .filter((reply) => reply !== last);
    const reply = choices[Math.floor(this.random() * choices.length)]!;
    this.lastReply.set(guildId, reply);
    return reply;
  }
}
