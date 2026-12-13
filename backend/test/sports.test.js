import test from "node:test";
import assert from "node:assert";
import { mapApiFootball, mapApiBasketball, mapFootballData } from "../sports.js";

test("API-Football mapping", () => {
  const live = mapApiFootball({ fixture: { id: 1, date: "2026-12-13T15:00:00+00:00", status: { short: "2H", elapsed: 67 } }, league: { name: "Premier League", country: "England" }, teams: { home: { name: "A" }, away: { name: "B" } }, goals: { home: 2, away: 1 } });
  assert.deepEqual([live.live, live.score, live.minute, live.league], [true, "2 - 1", 67, "England · Premier League"]);
  const up = mapApiFootball({ fixture: { id: 2, date: "x", status: { short: "NS" } }, league: { name: "L" }, teams: { home: { name: "A" }, away: { name: "B" } }, goals: { home: null, away: null } });
  assert.deepEqual([up.live, up.score], [false, ""]);
  const done = mapApiFootball({ fixture: { id: 3, date: "x", status: { short: "FT" } }, league: {}, teams: {}, goals: { home: 0, away: 0 } });
  assert.deepEqual([done.live, done.score], [false, "0 - 0"]);
});
test("API-Basketball mapping", () => {
  const g = mapApiBasketball({ id: 5, date: "x", status: { short: "Q3" }, league: { name: "NBA" }, country: { name: "USA" }, teams: { home: { name: "H" }, away: { name: "A" } }, scores: { home: { total: 78 }, away: { total: 74 } } });
  assert.deepEqual([g.live, g.score, g.sport], [true, "78 - 74", "Basketball"]);
});
test("football-data mapping", () => {
  assert.equal(mapFootballData({ id: 9, status: "IN_PLAY", competition: { name: "C" }, homeTeam: { name: "A" }, awayTeam: { name: "B" }, score: { fullTime: { home: 1, away: 0 } } }).live, true);
});
