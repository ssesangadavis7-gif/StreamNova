import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import compression from "compression";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { timingSafeEqual } from "node:crypto";
import { feedMatches } from "./sports.js";
import { parseM3U, parseJSON } from "./playlist.js";
import { createStore } from "./db.js";
import { streamInfo } from "./streams.js";

if (process.env.NODE_ENV === "production" && (!process.env.JWT_SECRET || !process.env.ADMIN_KEY || process.env.ADMIN_KEY === "change-admin-key")) {
  console.error("Set strong JWT_SECRET and ADMIN_KEY before running in production."); process.exit(1);
}
const store = await createStore();
const app = express();
app.set("trust proxy", 1); // behind the host's proxy, so rate limits see the real visitor address
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));
const ORIGINS = (process.env.CORS_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
app.use(cors(ORIGINS.length ? { origin: ORIGINS } : undefined)); // set CORS_ORIGIN to your website address in production
app.use(compression()); // smaller responses = less data for viewers
app.use(express.json({ limit: "100kb" }));
const limit = (windowMin, max, extra = {}) => rateLimit({ windowMs: windowMin * 60_000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: "Too many attempts, try again later" }, ...extra });
app.use("/api/", limit(1, 300));                                                  // general
app.use("/api/auth/", limit(15, 10));                                             // login / sign-up guessing
app.use("/api/admin/", limit(15, 10, { skipSuccessfulRequests: true }));          // only failed admin attempts count
app.use(express.static(new URL("./public", import.meta.url).pathname));

const SECRET = process.env.JWT_SECRET || "change-me";
const ADMIN_KEY = process.env.ADMIN_KEY || "change-admin-key";
const pub = ({ streamUrl, ...m }) => ({ ...m, hasStream: !!streamUrl });
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);

const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), SECRET); next(); }
  catch { res.status(401).json({ error: "Login required" }); }
};
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const admin = (req, res, next) =>
  same(req.headers["x-admin-key"] || "", ADMIN_KEY) ? next() : res.status(403).json({ error: "Admin only" });

app.get("/api/health", (_, res) => res.json({ ok: true, store: store.kind }));

app.get("/api/matches", wrap(async (req, res) => {
  const { sport, live } = req.query;
  const all = [...(await store.list()).filter(m => !m.hidden).map(pub), ...(await feedMatches())];
  res.set("Cache-Control", "public, max-age=5"); // small, cacheable responses save data
  res.json(all.filter(m => (!sport || m.sport === sport) && (live !== "1" || m.live)));
}));

app.post("/api/auth/register", wrap(async (req, res) => {
  const email = String((req.body || {}).email || "").trim().toLowerCase(), password = (req.body || {}).password;
  if (!email || !password || password.length < 6) return res.status(400).json({ error: "Email and 6+ char password required" });
  if (await store.findUser(email)) return res.status(409).json({ error: "Email already registered" });
  await store.addUser(email, await bcrypt.hash(password, 10));
  res.json({ token: jwt.sign({ email }, SECRET, { expiresIn: "7d" }) });
}));
app.post("/api/auth/login", wrap(async (req, res) => {
  const email = String((req.body || {}).email || "").trim().toLowerCase(), password = (req.body || {}).password || "";
  const u = await store.findUser(email);
  if (!u || !(await bcrypt.compare(password, u.hash))) return res.status(401).json({ error: "Wrong email or password" });
  res.json({ token: jwt.sign({ email }, SECRET, { expiresIn: "7d" }) });
}));

// Stream URL is only released to logged-in users
app.get("/api/stream/:id", auth, wrap(async (req, res) => {
  const m = await store.get(+req.params.id);
  if (!m || m.hidden || !m.streamUrl) return res.status(404).json({ error: "No stream for this match yet" });
  const info = streamInfo(m.streamUrl);
  info ? res.json(info) : res.status(404).json({ error: "Stream link is not valid" });
}));

// Admin
app.get("/api/admin/matches", admin, wrap(async (_, res) => res.json(await store.list())));
app.post("/api/admin/matches", admin, wrap(async (req, res) => res.status(201).json(await store.add(req.body))));
app.post("/api/admin/import", admin, express.text({ type: "*/*", limit: "2mb" }), wrap(async (req, res) => {
  const items = (Array.isArray(req.body) ? parseJSON(req.body) : typeof req.body === "string" ? parseM3U(req.body) : []).slice(0, 500);
  if (!items.length) return res.status(400).json({ error: "No valid http(s) stream links found" });
  res.json({ imported: await store.addMany(items) });
}));
app.put("/api/admin/matches/:id", admin, wrap(async (req, res) => {
  const m = await store.update(+req.params.id, req.body);
  m ? res.json(m) : res.status(404).json({ error: "Not found" });
}));
app.delete("/api/admin/matches/:id", admin, wrap(async (req, res) => { await store.remove(+req.params.id); res.status(204).end(); }));

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: "Server error" }); });
app.listen(process.env.PORT || 4000, () => console.log(`StreamNova API running (${store.kind} store)`));
