CREATE TABLE ping_replies (
  guild_id TEXT NOT NULL REFERENCES guild_settings(guild_id) ON DELETE CASCADE,
  reply TEXT NOT NULL CHECK (char_length(btrim(reply)) > 0 AND char_length(reply) <= 500),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (guild_id, reply)
);
