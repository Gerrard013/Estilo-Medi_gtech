CREATE TABLE IF NOT EXISTS ne_store(slug text PRIMARY KEY, data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS ne_orders(id bigserial PRIMARY KEY, slug text REFERENCES ne_store, data jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS ne_by_store ON ne_orders(slug,id DESC);
CREATE TABLE IF NOT EXISTS ne_audit(id bigserial PRIMARY KEY, at timestamptz DEFAULT now(), actor text, action text, slug text, detail text);
CREATE TABLE IF NOT EXISTS ne_photo(id uuid PRIMARY KEY, slug text REFERENCES ne_store, data text NOT NULL);
CREATE TABLE IF NOT EXISTS ne_views(slug text PRIMARY KEY,n bigint DEFAULT 0);
