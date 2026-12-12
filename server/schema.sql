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

CREATE TABLE IF NOT EXISTS media_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 asset_id text,
 public_id text NOT NULL UNIQUE,
 resource_type text NOT NULL CHECK(resource_type IN ('image','video','raw')),
 secure_url text NOT NULL,
 format text NOT NULL DEFAULT '',
 bytes bigint NOT NULL DEFAULT 0,
 width integer,
 height integer,
 duration double precision,
 original_filename varchar(255) NOT NULL DEFAULT '',
 caption varchar(500) NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS media_user_time ON media_assets(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS video_posts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE CASCADE,
 caption varchar(1000) NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS video_posts_time ON video_posts(created_at DESC);


CREATE TABLE IF NOT EXISTS chat_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body varchar(2000) NOT NULL DEFAULT '',
 image_url text,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT chat_messages_body_or_image_check CHECK(char_length(body)>0 OR image_url IS NOT NULL)
);
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE chat_messages ALTER COLUMN body SET DEFAULT '';
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_body_check;
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_body_or_image_check;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_body_or_image_check CHECK(char_length(body)>0 OR image_url IS NOT NULL);
CREATE INDEX IF NOT EXISTS chat_pair_time ON chat_messages(sender_id,recipient_id,created_at DESC);
CREATE TABLE IF NOT EXISTS hub_presence (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 x double precision NOT NULL DEFAULT 0,
 z double precision NOT NULL DEFAULT 0,
 display_name varchar(18) NOT NULL DEFAULT 'Player',
 updated_at timestamptz NOT NULL DEFAULT now(),
 camera_yaw double precision NOT NULL DEFAULT 0,
 camera_pitch double precision NOT NULL DEFAULT 0
);
ALTER TABLE hub_presence ADD COLUMN IF NOT EXISTS camera_yaw double precision NOT NULL DEFAULT 0;
ALTER TABLE hub_presence ADD COLUMN IF NOT EXISTS camera_pitch double precision NOT NULL DEFAULT 0;

-- Group chat storage: a conversation has members and a shared message history.
CREATE TABLE IF NOT EXISTS chat_groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name varchar(48) NOT NULL,
 created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS chat_group_members (
 group_id uuid NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 joined_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(group_id,user_id)
);
CREATE INDEX IF NOT EXISTS chat_group_members_user ON chat_group_members(user_id,joined_at DESC);
CREATE TABLE IF NOT EXISTS chat_group_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 group_id uuid NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
 sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body varchar(2000) NOT NULL DEFAULT '',
 image_url text,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT chat_group_messages_body_or_image_check CHECK(char_length(body)>0 OR image_url IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS chat_group_messages_time ON chat_group_messages(group_id,created_at ASC);
