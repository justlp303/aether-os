CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 username varchar(24) NOT NULL UNIQUE CHECK(username ~ '^[a-z0-9_]{3,24}$'),
 password_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS app_state (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 state_key text NOT NULL CHECK(state_key IN ('notes','tasks','settings')),
 data jsonb NOT NULL DEFAULT 'null'::jsonb,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,state_key)
);
CREATE TABLE IF NOT EXISTS mail_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 subject varchar(160) NOT NULL DEFAULT '',
 body text NOT NULL CHECK(char_length(body)<=10000),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mail_sender_time ON mail_messages(sender_id,created_at DESC);
CREATE INDEX IF NOT EXISTS mail_recipient_time ON mail_messages(recipient_id,created_at DESC);
