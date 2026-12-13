// Live scores and fixtures from sports data providers. All feed data is cached to respect free-plan limits.
//
// 1) API-Sports (recommended, covers 1000+ football leagues worldwide plus basketball): set API_SPORTS_KEY.
//    Free plan = 100 requests per day per sport, so results are cached for API_SPORTS_TTL seconds (default 900).
//    Get a key at https://dashboard.api-football.com/register
// 2) football-data.org (fallback, major European leagues only): set FOOTBALL_DATA_KEY.
const AS_KEY = process.env.API_SPORTS_KEY || "";
const AS_TTL = (+process.env.API_SPORTS_TTL || 900) * 1000;
const FD_KEY = process.env.FOOTBALL_DATA_KEY || "";
const FD_TTL = 30_000;

const FB_LIVE = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"];
const FB_UPCOMING = ["NS", "TBD"];
const BB_LIVE = ["Q1", "Q2", "Q3", "Q4", "OT", "BT", "HT"];
const FD_LIVE = ["IN_PLAY", "PAUSED", "LIVE"];
const FD_UPCOMING = ["SCHEDULED", "TIMED"];

export function mapApiFootball(f) {
  const st = f.fixture?.status?.short;
  const up = FB_UPCOMING.includes(st);
  return {
    id: `af-${f.fixture.id}`, sport: "Football",
    league: [f.league?.country, f.league?.name].filter(Boolean).join(" · "),
    home: f.teams?.home?.name || "TBD", away: f.teams?.away?.name || "TBD",
    score: up ? "" : `${f.goals?.home ?? 0} - ${f.goals?.away ?? 0}`,
    live: FB_LIVE.includes(st), minute: FB_LIVE.includes(st) ? f.fixture?.status?.elapsed || null : null,
    kickoff: f.fixture.date, status: st, hasStream: false,
  };
}

export function mapApiBasketball(g) {
  const st = g.status?.short;
  const up = st === "NS";
  return {
    id: `ab-${g.id}`, sport: "Basketball",
    league: [g.country?.name, g.league?.name].filter(Boolean).join(" · "),
    home: g.teams?.home?.name || "TBD", away: g.teams?.away?.name || "TBD",
    score: up ? "" : `${g.scores?.home?.total ?? 0} - ${g.scores?.away?.total ?? 0}`,
    live: BB_LIVE.includes(st), kickoff: g.date, status: st, hasStream: false,
  };
}

export function mapFootballData(m) {
  const up = FD_UPCOMING.includes(m.status);
  const ft = m.score?.fullTime || {};
  return {
    id: `fd-${m.id}`, sport: "Football", league: m.competition?.name || "",
    home: m.homeTeam?.shortName || m.homeTeam?.name || "TBD", away: m.awayTeam?.shortName || m.awayTeam?.name || "TBD",
    score: up ? "" : `${ft.home ?? 0} - ${ft.away ?? 0}`,
    live: FD_LIVE.includes(m.status), kickoff: m.utcDate, status: m.status, hasStream: false,
  };
}

const caches = {};
async function cached(name, ttl, load) {
  const c = caches[name] ||= { at: 0, data: [] };
  if (Date.now() - c.at < ttl) return c.data;
  try { c.data = await load(); c.at = Date.now(); }
  catch (e) { console.error(`Sports feed error (${name}):`, e.message); c.at = Date.now() - ttl + 30_000; } // retry in 30s, keep last good data
  return c.data;
}
const getJson = async (url, headers) => {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};
const today = () => new Date().toISOString().slice(0, 10);

export async function feedMatches() {
  if (AS_KEY) {
    const h = { "x-apisports-key": AS_KEY };
    const [fb, bb] = await Promise.all([
      cached("af", AS_TTL, async () => (await getJson(`https://v3.football.api-sports.io/fixtures?date=${today()}`, h)).response.map(mapApiFootball)),
      cached("ab", AS_TTL, async () => (await getJson(`https://v1.basketball.api-sports.io/games?date=${today()}`, h)).response.map(mapApiBasketball)),
    ]);
    return [...fb, ...bb];
  }
  if (FD_KEY) {
    return cached("fd", FD_TTL, async () => (await getJson("https://api.football-data.org/v4/matches", { "X-Auth-Token": FD_KEY })).matches.map(mapFootballData));
  }
  return [];
}
