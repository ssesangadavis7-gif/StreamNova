import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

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

  async function start() {
    const token = localStorage.getItem("sn_token");
    const r = await fetch(`${API}/api/stream/${match.id}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401) { setNeed(true); return setMsg("Log in to watch"); }
    if (!r.ok) return setMsg("No stream available for this match yet");
    setNeed(false);
    const { url } = await r.json();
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
        <video ref={video} controls playsInline />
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
  const live = matches.filter(m => m.live);

  return (
    <>
      <header>
        <div className="logo"><svg width="30" height="30" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d4aff" /><stop offset="1" stopColor="#00c2ff" /></linearGradient></defs><circle cx="16" cy="16" r="15" fill="url(#g)" /><path d="M12 9l11 7-11 7z" fill="#fff" /></svg>StreamNova</div>
        <span className="sp" />
        <button className={"pill" + (dataSaver ? " on" : "")} onClick={toggle}>Data Saver: {dataSaver ? "On" : "Off"}</button>
      </header>
      <main>
        <h2 className="sec"><span className="dot" />Live now</h2>
        <div className="grid">
          {loading ? [1, 2, 3].map(i => <div key={i} className="sk" />) :
            live.length ? live.map(m => <Card key={m.id} m={m} onWatch={() => setWatch(m)} />) : <p className="mu">No live matches right now.</p>}
        </div>
        <div className="tabs">{SPORTS.map(s => <button key={s} className={"pill" + (s === sport ? " on" : "")} onClick={() => setSport(s)}>{s}</button>)}</div>
        <div className="grid">{!loading && matches.map(m => <Card key={m.id} m={m} onWatch={() => setWatch(m)} />)}</div>
      </main>
      {watch && <Player match={watch} dataSaver={dataSaver} onClose={() => setWatch(null)} />}
    </>
  );
}

function Card({ m, onWatch }) {
  return (
    <div className="card">
      <div className="mu">{m.sport} {m.live && <span className="live">● LIVE</span>}</div>
      <div className="row"><span>{m.home}</span>{m.away && <><span>vs</span><span>{m.away}</span></>}</div>
      <div className="row"><span>{m.score || (m.kickoff && new Date(m.kickoff).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</span></div>
      {m.live && <button className="wbtn" onClick={onWatch}>▶ Watch live</button>}
    </div>
  );
}
