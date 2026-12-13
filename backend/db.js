// Data store. Uses PostgreSQL when DATABASE_URL is set, otherwise an in-memory store for quick local testing.
import { readFileSync } from "node:fs";

const FIELDS = { sport: "sport", league: "league", home: "home", away: "away", score: "score", live: "live", hidden: "hidden", streamUrl: "stream_url" };
// Only these fields can be written, so request bodies can't set anything else.
const clean = b => Object.fromEntries(Object.keys(FIELDS).filter(k => b && k in b).map(k => [k, b[k]]));
const fromRow = r => ({ id: r.id, sport: r.sport, league: r.league || "", home: r.home, away: r.away || "", score: r.score || "", live: !!r.live, hidden: !!r.hidden, streamUrl: r.stream_url || "" });

function memoryStore() {
  let nextId = 5, matches = [
    { id: 1, sport: "Football", league: "National Premier Division", home: "City FC", away: "United", score: "1 - 1", live: true, hidden: false, streamUrl: process.env.STREAM_1 || "" },
    { id: 2, sport: "Basketball", league: "Pro League", home: "Hawks", away: "Titans", score: "78 - 74", live: true, hidden: false, streamUrl: "" },
    { id: 3, sport: "Tennis", league: "Open", home: "A. Mensah", away: "L. Novak", score: "6-4, 3-2", live: true, hidden: false, streamUrl: "" },
    { id: 4, sport: "Cricket", league: "T20 Series", home: "Lions", away: "Kings", score: "142/4", live: false, hidden: false, streamUrl: "" },
  ];
  const users = [];
  const add = async b => { const m = { league: "", away: "", score: "", live: false, hidden: false, streamUrl: "", ...clean(b), id: nextId++ }; matches.push(m); return m; };
  return {
    kind: "memory",
    list: async () => matches,
    get: async id => matches.find(m => m.id === id) || null,
    add,
    addMany: async items => { for (const i of items) await add(i); return items.length; },
    update: async (id, b) => { const m = matches.find(x => x.id === id); if (m) Object.assign(m, clean(b)); return m || null; },
    remove: async id => { matches = matches.filter(m => m.id !== id); },
    findUser: async email => users.find(u => u.email === email) || null,
    addUser: async (email, hash) => { users.push({ email, hash }); },
  };
}

async function pgStore(pool) {
  await pool.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const one = async (sql, p) => { const r = await pool.query(sql, p); return r.rows[0] ? fromRow(r.rows[0]) : null; };
  const add = async b => {
    const c = clean(b), keys = Object.keys(c);
    if (!keys.length) throw new Error("Empty match");
    return one(`INSERT INTO matches (${keys.map(k => FIELDS[k]).join(",")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(",")}) RETURNING *`, keys.map(k => c[k]));
  };
  return {
    kind: "postgres",
    list: async () => (await pool.query("SELECT * FROM matches ORDER BY id")).rows.map(fromRow),
    get: id => one("SELECT * FROM matches WHERE id=$1", [id]),
    add,
    addMany: async items => { for (const i of items) await add(i); return items.length; },
    update: async (id, b) => {
      const c = clean(b), keys = Object.keys(c);
      if (!keys.length) return one("SELECT * FROM matches WHERE id=$1", [id]);
      return one(`UPDATE matches SET ${keys.map((k, i) => `${FIELDS[k]}=$${i + 1}`).join(",")} WHERE id=$${keys.length + 1} RETURNING *`, [...keys.map(k => c[k]), id]);
    },
    remove: async id => { await pool.query("DELETE FROM matches WHERE id=$1", [id]); },
    findUser: async email => { const r = await pool.query("SELECT email, password_hash FROM users WHERE email=$1", [email]); return r.rows[0] ? { email: r.rows[0].email, hash: r.rows[0].password_hash } : null; },
    addUser: async (email, hash) => { await pool.query("INSERT INTO users (email, password_hash) VALUES ($1,$2)", [email, hash]); },
  };
}

export async function createStore(pool) {
  if (!pool && process.env.DATABASE_URL) {
    const pg = (await import("pg")).default;
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool ? pgStore(pool) : memoryStore();
}
