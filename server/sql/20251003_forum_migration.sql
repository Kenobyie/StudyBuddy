-- Forum migration: move replies, votes, and tags to MySQL

CREATE TABLE IF NOT EXISTS forum_replies (
  id CHAR(36) PRIMARY KEY,
  post_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (post_id),
  INDEX (user_id)
);

CREATE TABLE IF NOT EXISTS forum_votes (
  post_id BIGINT NOT NULL,
  user_id BIGINT NOT NULL,
  value TINYINT NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS forum_tags (
  post_id BIGINT NOT NULL,
  tag VARCHAR(64) NOT NULL,
  PRIMARY KEY (post_id, tag),
  INDEX (tag)
);
