// Live football fixtures and scores from football-data.org (free plan covers major leagues).
// Get a free key at https://www.football-data.org/client/register and set FOOTBALL_DATA_KEY.
const KEY = process.env.FOOTBALL_DATA_KEY || "";
const TTL = 30_000; // free plan allows ~10 requests/minute, so cache for 30 seconds
let cache = { at: 0, data: [] };

const LIVE = ["IN_PLAY", "PAUSED", "LIVE"];
const UPCOMING = ["SCHEDULED", "TIMED"];

export function mapMatch(m) {
  const upcoming = UPCOMING.includes(m.status);
  const ft = m.score?.fullTime || {};
  return {
    id: `fd-${m.id}`,
    sport: "Football",
    league: m.competition?.name || "",
    home: m.homeTeam?.shortName || m.homeTeam?.name || "TBD",
    away: m.awayTeam?.shortName || m.awayTeam?.name || "TBD",
    score: upcoming ? "" : `${ft.home ?? 0} - ${ft.away ?? 0}`,
    live: LIVE.includes(m.status),
    kickoff: m.utcDate,
    status: m.status,
    hasStream: false,
  };
}

export async function footballMatches() {
  if (!KEY) return [];
  if (Date.now() - cache.at < TTL) return cache.data;
  try {
    const r = await fetch("https://api.football-data.org/v4/matches", { headers: { "X-Auth-Token": KEY } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { matches = [] } = await r.json();
    cache = { at: Date.now(), data: matches.map(mapMatch) };
  } catch (e) {
    console.error("Sports feed error:", e.message);
    cache.at = Date.now() - TTL + 5_000; // retry in 5 seconds, keep serving the last good data
  }
  return cache.data;
}
