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


-- Aether community, profile, badges, and community app market.
CREATE TABLE IF NOT EXISTS user_profiles (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 display_name varchar(32) NOT NULL DEFAULT '',
 bio varchar(280) NOT NULL DEFAULT '',
 avatar_url text NOT NULL DEFAULT '',
 banner_url text NOT NULL DEFAULT '',
 profile_visibility text NOT NULL DEFAULT 'public' CHECK(profile_visibility IN ('public','friends','private')),
 online_status_visibility text NOT NULL DEFAULT 'friends' CHECK(online_status_visibility IN ('everyone','friends','nobody')),
 allow_friend_requests boolean NOT NULL DEFAULT true,
 message_privacy text NOT NULL DEFAULT 'everyone' CHECK(message_privacy IN ('everyone','friends','nobody')),
 share_activity boolean NOT NULL DEFAULT true,
 selected_badges text[] NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS badge_catalog (
 badge_key varchar(40) PRIMARY KEY,
 name varchar(60) NOT NULL,
 description varchar(240) NOT NULL,
 icon varchar(12) NOT NULL,
 rarity varchar(20) NOT NULL DEFAULT 'standard'
);
INSERT INTO badge_catalog(badge_key,name,description,icon,rarity) VALUES
 ('plus','Plus','Aether Plus membership.','◆','epic'),
 ('admin','Admin','Official Aether OS administrator.','✦','legendary'),
 ('grandmaster','Queen','Awarded for verified chess mastery.','♛','legendary'),
 ('creator','Developer','Published an app in the Aether App Market.','✧','rare'),
 ('explorer','Explorer','Visited the Aether 3D Hub.','◇','standard'),
 ('early_supporter','Since the Beginning','A member of Aether during its early days.','★','rare'),
 ('community_star','Community Star','Recognized for helping the Aether community.','✺','epic'),
 ('bug_hunter','Bug Hunter','For finding bugs, reporting glitches, and helping make Aether OS better.','🔍','epic')
ON CONFLICT(badge_key) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,icon=EXCLUDED.icon,rarity=EXCLUDED.rarity;
CREATE TABLE IF NOT EXISTS user_badges (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 badge_key varchar(40) NOT NULL REFERENCES badge_catalog(badge_key),
 awarded_by uuid REFERENCES users(id) ON DELETE SET NULL,
 awarded_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,badge_key)
);
CREATE INDEX IF NOT EXISTS user_badges_user ON user_badges(user_id,awarded_at DESC);
CREATE TABLE IF NOT EXISTS badge_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 target_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
 badge_key varchar(40) NOT NULL,
 action text NOT NULL CHECK(action IN ('grant','revoke')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS community_apps (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 creator_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 name varchar(48) NOT NULL,
 description varchar(240) NOT NULL DEFAULT '',
 version varchar(24) NOT NULL DEFAULT '1.0.0',
 icon_data text NOT NULL DEFAULT '',
 html text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS community_apps_updated ON community_apps(updated_at DESC);
CREATE TABLE IF NOT EXISTS community_app_installs (
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 app_id uuid NOT NULL REFERENCES community_apps(id) ON DELETE CASCADE,
 installed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,app_id)
);

-- Official Aether News announcements.
CREATE TABLE IF NOT EXISTS news_posts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title varchar(120) NOT NULL,
 category varchar(32) NOT NULL DEFAULT 'Announcement',
 summary varchar(240) NOT NULL DEFAULT '',
 body text NOT NULL CHECK(char_length(body)<=5000),
 author_name varchar(32) NOT NULL DEFAULT 'Aether Works',
 created_by uuid REFERENCES users(id) ON DELETE SET NULL,
 pinned boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS news_posts_feed ON news_posts(pinned DESC,created_at DESC);
INSERT INTO news_posts(title,category,summary,body,author_name,pinned)
SELECT 'AETHER OS: BEYOND THE BROWSER','Announcement','A new chapter for Aether is on the horizon.','Aether OS is growing beyond what it is today. We are working toward a standalone operating system experience: a new era of apps, features, customization, and possibilities. This is just the beginning.\n\nThe next era is coming.','Aether Works',true
WHERE NOT EXISTS (SELECT 1 FROM news_posts WHERE title='AETHER OS: BEYOND THE BROWSER');

CREATE TABLE IF NOT EXISTS friendships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), requester_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(requester_id<>recipient_id), UNIQUE(requester_id,recipient_id));
CREATE INDEX IF NOT EXISTS friendships_recipient_status ON friendships(recipient_id,status,created_at DESC);
CREATE TABLE IF NOT EXISTS user_blocks (blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, blocked_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(blocker_id,blocked_id), CHECK(blocker_id<>blocked_id));
CREATE TABLE IF NOT EXISTS user_reports (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, reported_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, reason varchar(40) NOT NULL, details varchar(1000) NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','reviewing','closed')), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz, reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL, CHECK(reporter_id<>reported_id));
CREATE INDEX IF NOT EXISTS user_reports_queue ON user_reports(status,created_at DESC);
CREATE TABLE IF NOT EXISTS user_notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind varchar(32) NOT NULL, title varchar(120) NOT NULL, body varchar(280) NOT NULL DEFAULT '', link varchar(80) NOT NULL DEFAULT '', is_read boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS user_notifications_feed ON user_notifications(user_id,is_read,created_at DESC);


-- Community music library. Audio is uploaded by users and published for everyone to stream.
CREATE TABLE IF NOT EXISTS music_tracks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 media_id uuid NOT NULL UNIQUE REFERENCES media_assets(id) ON DELETE CASCADE,
 title varchar(120) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS music_tracks_feed ON music_tracks(created_at DESC);
