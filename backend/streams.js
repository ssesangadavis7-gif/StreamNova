// Decide how a stored link should be played. HLS (.m3u8) plays in our player; YouTube links play in YouTube's own embed.
export function streamInfo(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:embed|live|shorts)\/([\w-]{6,})/) || [])[1];
  }
  if (id !== null) return /^[\w-]{6,20}$/.test(id) ? { type: "embed", url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` } : null;
  return { type: "hls", url: u.href };
}
