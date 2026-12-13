import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import PROVIDERS from "./providers.js";
import { LEGAL } from "./legal.js";

const API = import.meta.env.VITE_API || "http://localhost:4000";
const SPORTS = ["All", "Football", "Basketball", "Tennis", "Cricket"];
const FALLBACK = [
  { id: 1, sport: "Football", home: "City FC", away: "United", score: "1 - 1", live: true },
  { id: 2, sport: "Basketball", home: "Hawks", away: "Titans", score: "78 - 74", live: true },
];

function Player({ match, dataSaver, onClose }) {
  const video = useRef(null);
  const [msg, setMsg] = useState("Loading stream…");
  const [auth, setAuth] = useState({ email: "", password: "" });
  const [need, setNeed] = useState(false);
  const [embed, setEmbed] = useState("");

  async function start() {
    const token = localStorage.getItem("sn_token");
    const r = await fetch(`${API}/api/stream/${match.id}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401) { setNeed(true); return setMsg("Log in to watch"); }
    if (!r.ok) return setMsg("No stream available for this match yet");
    setNeed(false);
    const { url, type } = await r.json();
    if (type === "embed") { setEmbed(url); return setMsg(""); }
    if (Hls.isSupported()) {
      const hls = new Hls({ capLevelToPlayerSize: true, startLevel: dataSaver ? 0 : -1 });
      hls.loadSource(url); hls.attachMedia(video.current);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (dataSaver) hls.autoLevelCapping = hls.levels.findLastIndex(l => l.height <= 480);
        video.current.play(); setMsg("");
      });
    } else { video.current.src = url; video.current.play(); setMsg(""); }
  }
  useEffect(() => { start(); }, []);

  async function login(kind) {
    const r = await fetch(`${API}/api/auth/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(auth) });
    const d = await r.json();
    if (d.token) { localStorage.setItem("sn_token", d.token); start(); } else setMsg(d.error);
  }

  return (
    <div className="overlay">
      <div className="pbox">
        {embed ? <iframe className="vid" src={embed} title="Live stream" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" /> : <video ref={video} controls playsInline />}
        <div className="ptitle">{match.home} {match.score} {match.away}</div>
        {msg && <div className="pmsg">{msg}</div>}
        {need && (
          <div className="login">
            <input placeholder="Email" onChange={e => setAuth({ ...auth, email: e.target.value })} />
            <input type="password" placeholder="Password" onChange={e => setAuth({ ...auth, password: e.target.value })} />
            <button onClick={() => login("login")}>Log in</button>
            <button className="ghost" onClick={() => login("register")}>Create account</button>
          </div>
        )}
        <button className="close" onClick={onClose}>✕</button>
      </div>
    </div>
  );
}

export default function App() {
  const [matches, setMatches] = useState([]);
  const [sport, setSport] = useState("All");
  const [loading, setLoading] = useState(true);
  const [watch, setWatch] = useState(null);
  const [dataSaver, setDataSaver] = useState(localStorage.getItem("sn_ds") === "1");

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/matches${sport === "All" ? "" : `?sport=${sport}`}`)
      .then(r => r.json()).catch(() => FALLBACK.filter(m => sport === "All" || m.sport === sport))
      .then(d => { setMatches(d); setLoading(false); });
  }, [sport]);

  const toggle = () => { const v = !dataSaver; setDataSaver(v); localStorage.setItem("sn_ds", v ? "1" : "0"); };
  const [view, setView] = useState("matches");
  const [q, setQ] = useState("");
  const [legal, setLegal] = useState("");
  const [league, setLeague] = useState("All");
  const [limit, setLimit] = useState(40);
  const leagues = ["All", ...[...new Set(matches.map(m => m.league).filter(Boolean))].sort()];
  const shown = matches.filter(m => (league === "All" || m.league === league) && `${m.home} ${m.away} ${m.league} ${m.sport}`.toLowerCase().includes(q.toLowerCase()));
  const groups = shown.slice(0, limit).reduce((g, m) => { (g[m.league || "Other"] ||= []).push(m); return g; }, {});
  const live = shown.filter(m => m.live);

  return (
    <>
      <header>
        <div className="logo"><svg width="30" height="30" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d4aff" /><stop offset="1" stopColor="#00c2ff" /></linearGradient></defs><circle cx="16" cy="16" r="15" fill="url(#g)" /><path d="M12 9l11 7-11 7z" fill="#fff" /></svg>StreamNova</div>
        <nav>
          <button className={"pill" + (view === "matches" ? " on" : "")} onClick={() => setView("matches")}>Matches</button>
          <button className={"pill" + (view === "free" ? " on" : "")} onClick={() => setView("free")}>Free to watch</button>
        </nav>
        <span className="sp" />
        <button className={"pill" + (dataSaver ? " on" : "")} onClick={toggle}>Data Saver: {dataSaver ? "On" : "Off"}</button>
      </header>
      <main>
        {view === "free" ? (
          <>
            <h2 className="sec">Free and legal ways to watch</h2>
            <p className="mu">These are official services. What you can watch depends on your country, and some need a free account. We link to them; we do not host their video.</p>
            <div className="grid">{PROVIDERS.map(p => (
              <a key={p.name} className="card prov" href={p.url} target="_blank" rel="noopener noreferrer">
                <b>{p.name}</b><div className="mu">{p.sports}</div><p>{p.note}</p><span className="live">Visit ↗</span>
              </a>))}
            </div>
          </>
        ) : (
          <>
            <input className="search" placeholder="Search teams, leagues or sports" value={q} onChange={e => setQ(e.target.value)} />
            <h2 className="sec"><span className="dot" />Live now</h2>
            <div className="grid">
              {loading ? [1, 2, 3].map(i => <div key={i} className="sk" />) :
                live.length ? live.map(m => <Card key={m.id} m={m} onWatch={() => setWatch(m)} />) : <p className="mu">No live matches right now.</p>}
            </div>
            <div className="tabs">{SPORTS.map(s => <button key={s} className={"pill" + (s === sport ? " on" : "")} onClick={() => { setSport(s); setLeague("All"); setLimit(40); }}>{s}</button>)}</div>
            <select className="search" value={league} onChange={e => { setLeague(e.target.value); setLimit(40); }}>{leagues.map(l => <option key={l}>{l}</option>)}</select>
            {!loading && Object.entries(groups).map(([lg, list]) => (
              <section key={lg}><h3 className="lg">{lg}</h3><div className="grid">{list.map(m => <Card key={m.id} m={m} onWatch={() => setWatch(m)} />)}</div></section>
            ))}
            {shown.length > limit && <button className="wbtn" onClick={() => setLimit(limit + 40)}>Show more ({shown.length - limit} left)</button>}
          </>
        )}
      </main>
      <footer>
        {Object.keys(LEGAL).map(k => <button key={k} onClick={() => setLegal(k)}>{k}</button>)}
        <span className="mu">© {new Date().getFullYear()} StreamNova</span>
      </footer>
      {legal && (
        <div className="overlay" onClick={() => setLegal("")}>
          <div className="legal" onClick={e => e.stopPropagation()}><h3>{legal}</h3><p>{LEGAL[legal]}</p><button className="wbtn" onClick={() => setLegal("")}>Close</button></div>
        </div>
      )}
      {watch && <Player match={watch} dataSaver={dataSaver} onClose={() => setWatch(null)} />}
    </>
  );
}

function Card({ m, onWatch }) {
  return (
    <div className="card">
      <div className="mu">{m.sport} {m.live && <span className="live">● LIVE{m.minute ? ` ${m.minute}'` : ""}</span>}</div>
      <div className="row"><span>{m.home}</span>{m.away && <><span>vs</span><span>{m.away}</span></>}</div>
      <div className="row"><span>{m.score || (m.kickoff && new Date(m.kickoff).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</span></div>
      {m.live && <button className="wbtn" onClick={onWatch}>▶ Watch live</button>}
    </div>
  );
}
