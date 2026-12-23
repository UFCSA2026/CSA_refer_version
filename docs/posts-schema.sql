-- Posts table in D1 (ufcsa-production). The Worker runs the same statements
-- automatically on the first /api/posts request, so applying this file is optional.
-- npx wrangler@4 d1 execute ufcsa-production --remote --file docs/posts-schema.sql
CREATE TABLE IF NOT EXISTS ufcsa_posts (
  id TEXT PRIMARY KEY,                       -- random UUID
  slug TEXT NOT NULL UNIQUE,                 -- /en/posts/<slug>
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',          -- link previews and search description
  cover TEXT NOT NULL DEFAULT '',            -- /media/<id>, a bundled image or an https URL
  cover_alt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',             -- sanitized HTML, up to 1,000,000 characters
  embed_url TEXT NOT NULL DEFAULT '',        -- optional Xiumi H5 page (https://*.xiumi.us)
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  publish_at INTEGER,                        -- ms since epoch; a future time means scheduled
  author TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,                  -- also the optimistic-concurrency token
  external_images INTEGER NOT NULL DEFAULT 0 -- images still loading from other websites
);
CREATE INDEX IF NOT EXISTS posts_public ON ufcsa_posts(status, publish_at DESC);
