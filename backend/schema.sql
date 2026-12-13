CREATE TABLE IF NOT EXISTS users (id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS matches (id SERIAL PRIMARY KEY, sport TEXT NOT NULL, league TEXT, home TEXT NOT NULL, away TEXT,
  score TEXT, live BOOLEAN DEFAULT false, hidden BOOLEAN DEFAULT false, kickoff TIMESTAMPTZ, stream_url TEXT);
CREATE INDEX IF NOT EXISTS matches_live_idx ON matches (live, sport);
