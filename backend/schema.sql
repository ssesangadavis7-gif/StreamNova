CREATE TABLE users (id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE matches (id SERIAL PRIMARY KEY, sport TEXT NOT NULL, league TEXT, home TEXT NOT NULL, away TEXT NOT NULL,
  score TEXT, live BOOLEAN DEFAULT false, kickoff TIMESTAMPTZ, stream_url TEXT);
CREATE INDEX matches_live_idx ON matches (live, sport);
