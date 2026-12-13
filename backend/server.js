import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { footballMatches } from "./sports.js";
import { parseM3U, parseJSON } from "./playlist.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(new URL("./public", import.meta.url).pathname));

const SECRET = process.env.JWT_SECRET || "change-me";
const ADMIN_KEY = process.env.ADMIN_KEY || "change-admin-key";
let nextId = 5;
// In-memory store. See schema.sql for the PostgreSQL version of these tables.
let matches = [
  { id: 1, sport: "Football", league: "National Premier Division", home: "City FC", away: "United", score: "1 - 1", live: true, streamUrl: process.env.STREAM_1 || "" },
  { id: 2, sport: "Basketball", league: "Pro League", home: "Hawks", away: "Titans", score: "78 - 74", live: true, streamUrl: "" },
  { id: 3, sport: "Tennis", league: "Open", home: "A. Mensah", away: "L. Novak", score: "6-4, 3-2", live: true, streamUrl: "" },
  { id: 4, sport: "Cricket", league: "T20 Series", home: "Lions", away: "Kings", score: "142/4", live: false, streamUrl: "" },
];
const users = [];
const pub = ({ streamUrl, ...m }) => ({ ...m, hasStream: !!streamUrl });

const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET); next(); }
  catch { res.status(401).json({ error: "Login required" }); }
};
const admin = (req, res, next) =>
  req.headers["x-admin-key"] === ADMIN_KEY ? next() : res.status(403).json({ error: "Admin only" });

app.get("/api/health", (_, res) => res.json({ ok: true }));

app.get("/api/matches", async (req, res) => {
  const { sport, live } = req.query;
  const all = [...matches.filter(m => !m.hidden).map(pub), ...(await footballMatches())];
  res.set("Cache-Control", "public, max-age=5"); // small, cacheable responses save data
  res.json(all.filter(m => (!sport || m.sport === sport) && (live !== "1" || m.live)));
});

app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password || password.length < 6) return res.status(400).json({ error: "Email and 6+ char password required" });
  if (users.find(u => u.email === email)) return res.status(409).json({ error: "Email already registered" });
  users.push({ email, hash: await bcrypt.hash(password, 10) });
  res.json({ token: jwt.sign({ email }, SECRET, { expiresIn: "7d" }) });
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const u = users.find(x => x.email === email);
  if (!u || !(await bcrypt.compare(password || "", u.hash))) return res.status(401).json({ error: "Wrong email or password" });
  res.json({ token: jwt.sign({ email }, SECRET, { expiresIn: "7d" }) });
});

// Stream URL is only released to logged-in users
app.get("/api/stream/:id", auth, (req, res) => {
  const m = matches.find(x => x.id === +req.params.id);
  if (!m || m.hidden || !m.streamUrl) return res.status(404).json({ error: "No stream for this match yet" });
  res.json({ url: m.streamUrl });
});

// Admin
app.get("/api/admin/matches", admin, (_, res) => res.json(matches));
app.post("/api/admin/matches", admin, (req, res) => { const m = { id: nextId++, live: false, streamUrl: "", ...req.body }; matches.push(m); res.status(201).json(m); });
app.post("/api/admin/import", admin, express.text({ type: "*/*", limit: "2mb" }), (req, res) => {
  const items = (Array.isArray(req.body) ? parseJSON(req.body) : typeof req.body === "string" ? parseM3U(req.body) : []).slice(0, 500);
  if (!items.length) return res.status(400).json({ error: "No valid http(s) stream links found" });
  items.forEach(i => matches.push({ id: nextId++, ...i }));
  res.json({ imported: items.length });
});
app.put("/api/admin/matches/:id", admin, (req, res) => {
  const m = matches.find(x => x.id === +req.params.id);
  if (!m) return res.status(404).json({ error: "Not found" });
  Object.assign(m, req.body, { id: m.id }); res.json(m);
});
app.delete("/api/admin/matches/:id", admin, (req, res) => { matches = matches.filter(x => x.id !== +req.params.id); res.status(204).end(); });

app.listen(process.env.PORT || 4000, () => console.log("StreamNova API running"));
