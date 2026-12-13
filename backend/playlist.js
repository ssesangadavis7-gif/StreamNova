// Parse an M3U playlist or a JSON list into match/channel entries. Only http(s) links are kept.
const ok = u => /^https?:\/\//i.test(u || "");

export function parseM3U(text) {
  const out = []; let meta = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("#EXTINF")) {
      meta = {
        name: (line.split(",").slice(1).join(",") || "").trim(),
        group: (line.match(/group-title="([^"]*)"/i) || [])[1] || "Sports",
      };
    } else if (line && !line.startsWith("#") && ok(line)) {
      out.push({ sport: meta?.group || "Sports", league: "", home: meta?.name || "Channel", away: "", score: "", live: true, streamUrl: line });
      meta = null;
    }
  }
  return out;
}

export function parseJSON(list) {
  return list.filter(x => ok(x.streamUrl || x.url)).map(x => ({
    sport: x.sport || "Sports", league: x.league || "", home: x.home || x.name || "Channel", away: x.away || "",
    score: x.score || "", live: x.live !== false, streamUrl: x.streamUrl || x.url,
  }));
}
