# StreamNova

Original sports streaming platform: responsive website, Android app, API and admin panel.

| Folder | What | Tech |
|---|---|---|
| `web/` | Website | React + Vite, hls.js |
| `mobile/` | Android app | Flutter |
| `backend/` | API + admin panel (`/admin.html`) | Node.js + Express (PostgreSQL schema included) |
| `docs/prototype.html` | Design prototype | HTML |

## Quick start
    cd backend && cp .env.example .env && npm install && npm start     # API on :4000
    cd web && npm install && npm run dev                                 # website on :5173

Admin panel: http://localhost:4000/admin.html (admin key from `ADMIN_KEY`, default `change-admin-key`; change it before deploying).

## Live scores
Set `FOOTBALL_DATA_KEY` in `backend/.env` (free key from football-data.org). Today's football fixtures and live scores then appear automatically beside the matches you add in the admin panel. Responses are cached for 30 seconds to stay inside the free limit. Streams are still added per match by you, from licensed sources only.

## Database
    docker compose up -d          # local PostgreSQL
    # put DATABASE_URL from backend/.env.example into backend/.env, then restart the backend
    cd backend && npm test        # database tests

## Notes
- Data Saver: caps playback at 480p (web via hls.js level cap, app via saved setting), responses are small and cacheable.
- Stream URLs are only given to logged-in users. Add licensed HLS (.m3u8) URLs per match in the admin panel. Only use streams you have rights to broadcast.
- Data storage: with `DATABASE_URL` set, matches and accounts are saved in PostgreSQL and survive restarts (tables are created automatically). Without it, the backend uses temporary in-memory sample data. Start a local database with `docker compose up -d`.

## Bulk import
In the admin panel, paste or upload an M3U playlist or JSON list from a source you are licensed to use (for example, a playlist given by a rights holder). Each entry becomes a live channel with its stream link. JSON format: `[{"name":"Channel 1","sport":"Football","url":"https://.../index.m3u8"}]`.
