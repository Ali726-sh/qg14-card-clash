-- QG14 Card Clash — Production PostgreSQL Schema
-- Deploy alongside Express/WebSocket server when using hosted PostgreSQL (DATABASE_URL).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin', 'judge')),
  display_name TEXT NOT NULL,
  passcode_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rarities (
  id TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  border_hex TEXT NOT NULL,
  badge_hex TEXT NOT NULL,
  glow_hex TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS elements (
  id TEXT PRIMARY KEY,
  label_en TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  accent_hex TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS anime (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  genre TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS traits (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS abilities (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('offense', 'defense', 'tactical', 'special', 'counter'))
);

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  card_number INTEGER UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  anime_id TEXT NOT NULL REFERENCES anime(id),
  rarity_id TEXT NOT NULL REFERENCES rarities(id),
  attack INTEGER NOT NULL CHECK (attack >= 0),
  defense INTEGER NOT NULL CHECK (defense >= 0),
  element_id TEXT NOT NULL REFERENCES elements(id),
  trait_id TEXT NOT NULL REFERENCES traits(id),
  ability_id TEXT NOT NULL REFERENCES abilities(id),
  artwork_url TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  mode_id TEXT NOT NULL,
  total_rounds INTEGER NOT NULL CHECK (total_rounds >= 1),
  current_round INTEGER NOT NULL DEFAULT 0,
  starting_hp INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL CHECK (status IN ('preparation', 'active', 'paused', 'completed')),
  winner_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS match_access_tokens (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('judge', 'p1', 'p2')),
  token_hash TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_players (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK (slot IN ('p1', 'p2')),
  name TEXT NOT NULL,
  hp INTEGER NOT NULL DEFAULT 10,
  max_hp INTEGER NOT NULL DEFAULT 10,
  order_saved BOOLEAN NOT NULL DEFAULT FALSE,
  order_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  ready BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (match_id, slot)
);

CREATE TABLE IF NOT EXISTS card_assignments (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_slot TEXT NOT NULL CHECK (player_slot IN ('p1', 'p2')),
  card_id TEXT NOT NULL REFERENCES cards(id),
  position INTEGER NOT NULL CHECK (position >= 1),
  PRIMARY KEY (match_id, card_id),
  UNIQUE (match_id, player_slot, position)
);

CREATE TABLE IF NOT EXISTS rounds (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL CHECK (round_number >= 1),
  p1_card_id TEXT REFERENCES cards(id),
  p2_card_id TEXT REFERENCES cards(id),
  hp_start_p1 INTEGER NOT NULL,
  hp_start_p2 INTEGER NOT NULL,
  notes TEXT,
  opened_by TEXT NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (match_id, round_number)
);

CREATE TABLE IF NOT EXISTS ability_requests (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_slot TEXT NOT NULL CHECK (player_slot IN ('p1', 'p2')),
  card_id TEXT NOT NULL REFERENCES cards(id),
  ability_id TEXT NOT NULL REFERENCES abilities(id),
  round_number INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  judge_note TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ,
  decided_by TEXT
);

CREATE TABLE IF NOT EXISTS ability_usage (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_slot TEXT NOT NULL CHECK (player_slot IN ('p1', 'p2')),
  card_id TEXT NOT NULL REFERENCES cards(id),
  ability_id TEXT NOT NULL REFERENCES abilities(id),
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (match_id, player_slot, card_id, ability_id)
);

CREATE TABLE IF NOT EXISTS match_events (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_events_match_time ON match_events(match_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ability_requests_match_status ON ability_requests(match_id, status);
CREATE INDEX IF NOT EXISTS idx_card_assignments_match_player ON card_assignments(match_id, player_slot, position);
