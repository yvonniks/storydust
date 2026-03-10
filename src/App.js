import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ── Audio ─────────────────────────────────────────────────────────────────────
let sharedAudioCtx = null;
function getAudioCtx() {
  if (!sharedAudioCtx) {
    try { sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playMagicMusic() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  [[523,.0],[659,.3],[784,.6],[1047,.9],[784,1.3],[880,1.6],[1047,1.9],[1319,2.3]].forEach(([f,t]) => {
    try {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = "sine";
      o.frequency.setValueAtTime(f, ctx.currentTime + t);
      g.gain.setValueAtTime(0, ctx.currentTime + t);
      g.gain.linearRampToValueAtTime(.13, ctx.currentTime + t + .05);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .5);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + .7);
    } catch (e) {}
  });
}

// ── Voice selection ───────────────────────────────────────────────────────────
function getBestVoice(utterLang) {
  const voices = window.speechSynthesis.getVoices();
  if (utterLang === "en-US") {
    const preferred = ["Samantha","Karen","Moira","Tessa","Fiona","Veena","Victoria","Allison","Susan","Zoe"];
    for (const name of preferred) {
      const v = voices.find(v => v.name.includes(name) && v.lang.startsWith("en"));
      if (v) return v;
    }
    return voices.find(v => v.lang === "en-US") || voices.find(v => v.lang.startsWith("en")) || null;
  }
  if (utterLang === "de-DE") {
    const preferred = ["Anna","Petra","Marlene","Yannick"];
    for (const name of preferred) {
      const v = voices.find(v => v.name.includes(name) && v.lang.startsWith("de"));
      if (v) return v;
    }
    return voices.find(v => v.lang === "de-DE") || voices.find(v => v.lang.startsWith("de")) || null;
  }
  if (utterLang === "zh-CN") {
    return voices.find(v => v.lang === "zh-CN") || voices.find(v => v.lang.startsWith("zh")) || null;
  }
  return null;
}

function speakWord(word, lang) {
  const utterLang = lang === "de" ? "de-DE" : "zh-CN";
  const u = new SpeechSynthesisUtterance(word);
  u.lang = utterLang; u.rate = 0.75; u.pitch = 1.05;
  const voice = getBestVoice(utterLang);
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

// ── Confetti ──────────────────────────────────────────────────────────────────
function Confetti({ active }) {
  const ref = useRef(), raf = useRef(), pts = useRef([]);
  useEffect(() => {
    if (!active) return;
    const c = ref.current;
    if (!c) return;
    const cx = c.getContext("2d");
    c.width = c.offsetWidth; c.height = c.offsetHeight;
    const cols = ["#a78bfa","#f472b6","#34d399","#fbbf24","#60a5fa","#fb923c"];
    pts.current = Array.from({ length: 120 }, () => ({
      x: Math.random() * c.width, y: -20, r: Math.random() * 7 + 3,
      color: cols[Math.floor(Math.random() * cols.length)],
      sp: Math.random() * 3 + 2, dr: (Math.random() - .5) * 1.8,
      ang: 0, spin: Math.random() * .2 - .1, shape: Math.random() > .5 ? "c" : "r"
    }));
    const draw = () => {
      cx.clearRect(0, 0, c.width, c.height);
      pts.current.forEach(p => {
        p.y += p.sp; p.x += p.dr; p.ang += p.spin;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.ang);
        cx.fillStyle = p.color; cx.globalAlpha = Math.max(0, 1 - p.y / c.height);
        if (p.shape === "c") { cx.beginPath(); cx.arc(0, 0, p.r, 0, Math.PI * 2); cx.fill(); }
        else cx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        cx.restore();
      });
      pts.current = pts.current.filter(p => p.y < c.height + 20);
      if (pts.current.length > 0) raf.current = requestAnimationFrame(draw);
    };
    raf.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);
  if (!active) return null;
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none z-20" />;
}

// ── Stars ─────────────────────────────────────────────────────────────────────
const STARS = Array.from({ length: 60 }, (_, i) => ({
  id: i, x: Math.random() * 100, y: Math.random() * 100,
  sz: Math.random() * 2 + .5, d: Math.random() * 4
}));
function Stars() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <style>{`
        @keyframes tw{from{opacity:.1}to{opacity:.8}}
        @keyframes driftA{0%,100%{transform:translate(0px,0px)}50%{transform:translate(3px,-4px)}}
        @keyframes driftB{0%,100%{transform:translate(0px,0px)}50%{transform:translate(-3px,3px)}}
        @keyframes driftC{0%,100%{transform:translate(0px,0px)}50%{transform:translate(2px,3px)}}
      `}</style>
      {STARS.map(p => {
        const drift = ["driftA","driftB","driftC"][p.id % 3];
        return (
          <div key={p.id} className="absolute rounded-full bg-white"
            style={{
              left: `${p.x}%`, top: `${p.y}%`, width: p.sz, height: p.sz,
              animation: `tw ${2.5+p.d*.3}s ${p.d}s infinite alternate, ${drift} ${7+p.d*.6}s ${p.d*.8}s infinite ease-in-out`
            }} />
        );
      })}
    </div>
  );
}

// ── UI primitives ─────────────────────────────────────────────────────────────
const GradText = ({ children, className = "" }) => (
  <span className={className} style={{ background: "linear-gradient(90deg,#a78bfa,#f472b6,#fbbf24)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
    {children}
  </span>
);

function Card({ children, wide }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg,#0f0c29,#302b63,#24243e)" }}>
      <Stars />
      <div className="relative z-10 w-full" style={{ maxWidth: wide ? 700 : 460 }}>
        <div className="text-center mb-5">
          <GradText className="text-4xl font-black tracking-tight block">✨ StoryDust</GradText>
          <p className="text-purple-300 text-xs mt-1 tracking-widest uppercase">Magical Bedtime Stories</p>
        </div>
        <div className="rounded-3xl shadow-2xl overflow-hidden"
          style={{ background: "rgba(255,255,255,0.07)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.13)" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Progress({ s, total }) {
  return (
    <div className="px-8 pb-6">
      <div className="text-xs text-purple-400 mb-1">Step {s} of {total}</div>
      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}>
        <div className="h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${(s/total)*100}%`, background: "linear-gradient(90deg,#a78bfa,#f472b6)" }} />
      </div>
    </div>
  );
}

function PBtn({ children, onClick, disabled, className = "" }) {
  const handle = () => { getAudioCtx(); if (onClick) onClick(); };
  return (
    <button onClick={handle} disabled={disabled}
      className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-base text-white transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 shadow-lg ${className}`}
      style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>
      {children}
    </button>
  );
}

function GBtn({ children, onClick, className = "" }) {
  return (
    <button onClick={onClick}
      className={`flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold text-base text-purple-300 hover:text-white transition-all duration-200 active:scale-95 ${className}`}
      style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
      {children}
    </button>
  );
}

function ChoiceBtn({ selected, onClick, children }) {
  return (
    <button onClick={onClick}
      className="py-4 rounded-2xl font-bold capitalize text-white transition-all duration-200 active:scale-95"
      style={{
        background: selected ? "linear-gradient(135deg,#7c3aed,#db2777)" : "rgba(255,255,255,0.07)",
        border: `1px solid ${selected ? "transparent" : "rgba(255,255,255,0.12)"}`
      }}>
      {children}
    </button>
  );
}

// ── Word popup ────────────────────────────────────────────────────────────────
function WordPopup({ word, def, lang, onClose }) {
  if (!word) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
      onClick={onClose}
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)" }}>
      <div className="rounded-3xl p-6 shadow-2xl text-center max-w-xs w-full"
        onClick={e => e.stopPropagation()}
        style={{ background: "linear-gradient(135deg,#1e1b4b,#312e81)", border: "1px solid rgba(167,139,250,0.5)" }}>
        <div className="text-4xl mb-2">📚</div>
        <div className="text-3xl font-black text-yellow-300 mb-1">{word}</div>
        <div className="text-purple-300 text-xs mb-4">{lang === "de" ? "🇩🇪 German" : "🇨🇳 Chinese"} word</div>
        {def
          ? <div className="text-white text-base font-medium rounded-2xl px-4 py-3" style={{ background: "rgba(255,255,255,0.1)" }}>{def}</div>
          : <div className="flex items-center justify-center gap-2 text-purple-400 text-sm">
              <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
              Looking up…
            </div>
        }
        <button onClick={onClose} className="mt-5 text-purple-400 text-sm hover:text-white transition">Tap anywhere to close ✕</button>
      </div>
    </div>
  );
}

// ── Glossary ──────────────────────────────────────────────────────────────────
function Glossary({ words, defs, lang }) {
  const [open, setOpen] = useState(false);
  if (!words.length) return null;
  return (
    <div className="rounded-2xl overflow-hidden mb-4"
      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between px-4 py-3 text-left">
        <span className="text-yellow-300 font-bold text-sm">📖 {lang === "de" ? "German" : "Chinese"} Word List ({words.length})</span>
        <span className="text-purple-300 text-xs">{open ? "▲ Hide" : "▼ Show"}</span>
      </button>
      {open && (
        <div className="px-4 pb-4 grid grid-cols-2 gap-2">
          {words.map(w => (
            <div key={w} className="rounded-xl px-3 py-2 flex items-start gap-1.5" style={{ background: "rgba(255,255,255,0.07)" }}>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-yellow-300 text-sm">{w}</div>
                <div className="text-purple-200 text-xs mt-0.5">{defs[w.toLowerCase()] ?? "—"}</div>
              </div>
              <button onClick={() => speakWord(w, lang)}
                className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-purple-300 hover:text-white hover:bg-white/10 transition text-xs mt-0.5"
                title="Listen to pronunciation">🔊</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Story text — position-based highlight ─────────────────────────────────────
function StoryText({ text, lang, hardSet, onTap, hlCharIndex }) {
  const paragraphs = useMemo(() => {
    const result = [];
    let pos = 0;
    const parts = text.split(/(\n+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\n+$/.test(part)) { pos += part.length; continue; }
      const paraTokens = [];
      const re = /(\S+|\s+)/g;
      let m;
      while ((m = re.exec(part)) !== null) {
        paraTokens.push({ text: m[0], offset: pos + m.index });
      }
      result.push(paraTokens);
      pos += part.length;
    }
    return result;
  }, [text]);

  return (
    <div className="space-y-5">
      {paragraphs.map((tokens, pi) => (
        <p key={pi} className="leading-8 text-base font-serif" style={{ color: "rgba(255,255,255,0.93)" }}>
          {tokens.map((tok, ti) => {
            if (/^\s+$/.test(tok.text)) return <span key={ti}>{tok.text}</span>;
            const clean = tok.text.replace(/[.,!?;:"""''«»]/g, "");
            const isHard = lang !== "en" && hardSet.has(clean);
            const isHL = hlCharIndex !== null && tok.offset === hlCharIndex;
            return (
              <span key={ti}
                onClick={() => lang !== "en" && clean && onTap(clean)}
                className={`transition-colors duration-100
                  ${lang !== "en" && clean ? "cursor-pointer active:opacity-60" : ""}
                  ${isHard ? "border-b-2 border-dotted border-yellow-400" : ""}
                  ${isHL ? "text-yellow-300 font-bold" : ""}`}
                style={isHL ? { textShadow: "0 0 10px #fbbf24" } : {}}>
                {tok.text}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

// ── Favorites list ────────────────────────────────────────────────────────────
function FavoritesList({ favorites, onLoad, onDelete, onClose }) {
  if (!favorites.length) return (
    <Card>
      <div className="p-8 text-center">
        <div className="text-5xl mb-4">📚</div>
        <h2 className="text-xl font-black text-white mb-2">No saved stories yet</h2>
        <p className="text-purple-300 text-sm mb-6">Create a story and tap ♡ to save it to your library</p>
        <GBtn onClick={onClose} className="w-full">← Back</GBtn>
      </div>
    </Card>
  );
  return (
    <Card wide>
      <div className="p-6">
        <div className="flex items-center justify-between mb-5">
          <GradText className="text-2xl font-black block">My Story Library</GradText>
          <GBtn onClick={onClose}>← Back</GBtn>
        </div>
        <div className="space-y-3 overflow-y-auto" style={{ maxHeight: 440 }}>
          {favorites.map(fav => (
            <div key={fav.id} className="rounded-2xl p-4 flex items-center gap-3"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
              {fav.image && (
                <img src={fav.image} className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                  alt="" onError={e => { e.target.style.display = "none"; }} />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold text-sm truncate">{fav.title}</div>
                <div className="text-purple-300 text-xs mt-0.5">{new Date(fav.date).toLocaleDateString()}</div>
                <div className="text-purple-400 text-xs mt-1 truncate">{fav.story.en.substring(0, 80)}…</div>
              </div>
              <div className="flex flex-col gap-2 flex-shrink-0 items-center">
                <button onClick={() => onLoad(fav)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white active:scale-95 shadow"
                  style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>▶ Read</button>
                <button onClick={() => onDelete(fav.id)} className="text-red-400 text-xs hover:text-red-300 transition">🗑 Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ── Constants ─────────────────────────────────────────────────────────────────
const INTERESTS = ["Animals","Space & Stars","Ocean & Sea Life","Dinosaurs","Magic & Fantasy",
  "Sports","Music","Art & Drawing","Nature & Forest","Superheroes","Vehicles","Cooking & Food","Science"];
const STYLES = [
  { value: "funny",       label: "Funny & Silly",        emoji: "😄", desc: "Giggles guaranteed" },
  { value: "adventurous", label: "Adventurous",          emoji: "🌟", desc: "Thrilling quests" },
  { value: "gentle",      label: "Gentle & Calming",     emoji: "🌙", desc: "Peaceful & soothing" },
  { value: "magical",     label: "Magical & Enchanting", emoji: "✨", desc: "Fantasy & wonder" },
  { value: "educational", label: "Educational",          emoji: "📚", desc: "Fun facts & learning" },
];
const LANGS = [
  { code: "en", flag: "🇺🇸", label: "English" },
  { code: "de", flag: "🇩🇪", label: "German" },
  { code: "zh", flag: "🇨🇳", label: "Chinese" },
];

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep]           = useState(0);
  const [form, setForm]           = useState({ age: "", gender: "", interests: [], style: "", lesson: "" });
  const [stories, setStories]     = useState({ en: "", de: "", zh: "" });
  const [hardWords, setHardWords] = useState({ de: [], zh: [] });
  const [defs, setDefs]           = useState({});
  const [lang, setLang]           = useState("en");
  const [confetti, setConfetti]   = useState(false);
  const [tts, setTts]             = useState("idle");
  const [hlCharIndex, setHlCharIndex] = useState(null);
  const [popup, setPopup]         = useState(null);
  const [translating, setTranslating] = useState(false);
  const [error, setError]         = useState("");
  const [generating, setGenerating] = useState(false);

  const [storyImage, setStoryImage]     = useState(null);
  const [imageLoading, setImageLoading] = useState(false);

  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem("storydust_favorites") || "[]"); } catch { return []; }
  });
  const [showFavorites, setShowFavorites] = useState(false);
  const [isFavorited, setIsFavorited]     = useState(false);
  const [currentFavId, setCurrentFavId]   = useState(null);

  const [groqKey, setGroqKey]         = useState(() => localStorage.getItem("storydust_groq_key") || "");
  const [anthropicKey, setAnthropicKey] = useState(() => localStorage.getItem("storydust_anthropic_key") || "");
  const [openAIKey, setOpenAIKey]       = useState(() => localStorage.getItem("storydust_openai_key") || "");
  const [showKeyInput, setShowKeyInput] = useState(false);

  const setF = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const currentStory = (lang !== "en" && stories[lang]) ? stories[lang] : stories.en;
  const activeHW     = hardWords[lang] || [];
  const hardSet      = new Set(activeHW);

  // ── AI call ───────────────────────────────────────────────────────────────
  const ai = useCallback(async (prompt) => {
    const gKey = process.env.REACT_APP_GROQ_KEY || localStorage.getItem("storydust_groq_key");
    if (gKey) {
      let res;
      try {
        res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${gKey}` },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 2048,
          }),
        });
      } catch (netErr) {
        throw new Error("Network error. (" + netErr.message + ")");
      }
      let data;
      try { data = await res.json(); } catch {
        throw new Error("Groq returned an unexpected response (HTTP " + res.status + ").");
      }
      if (data.error) throw new Error("Groq: " + data.error.message);
      return data.choices?.[0]?.message?.content || "";
    }

    const aKey = process.env.REACT_APP_ANTHROPIC_KEY || localStorage.getItem("storydust_anthropic_key");
    if (aKey) {
      let res;
      try {
        res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": aKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({
            model: "claude-haiku-4-5-20251001",
            max_tokens: 2048,
            messages: [{ role: "user", content: prompt }],
          }),
        });
      } catch (netErr) {
        throw new Error("Network error. (" + netErr.message + ")");
      }
      let data;
      try { data = await res.json(); } catch {
        throw new Error("Anthropic returned an unexpected response (HTTP " + res.status + ").");
      }
      if (data.error) throw new Error("Anthropic: " + data.error.message);
      return data.content?.[0]?.text || "";
    }

    if (!window.claude?.complete) throw new Error("Add a free Groq key in Settings (⚙️) to generate stories.");
    try {
      const result = await window.claude.complete(prompt);
      if (typeof result === "string") return result;
      if (result?.content) return result.content;
      if (result?.text)    return result.text;
      return String(result);
    } catch (e) { throw e; }
  }, []);

  // ── TTS ───────────────────────────────────────────────────────────────────
  const stopTTS = useCallback(() => {
    window.speechSynthesis.cancel();
    setTts("idle"); setHlCharIndex(null);
  }, []);

  const startTTS = useCallback(() => {
    if (!currentStory) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(currentStory);
    let utterLang = "en-US";
    if (lang === "de") utterLang = "de-DE";
    else if (lang === "zh") utterLang = "zh-CN";
    u.lang = utterLang; u.rate = 0.88; u.pitch = 1.05;
    const voice = getBestVoice(utterLang);
    if (voice) u.voice = voice;
    u.onboundary = e => { if (e.name === "word") setHlCharIndex(e.charIndex); };
    u.onend   = () => { setTts("idle"); setHlCharIndex(null); };
    u.onerror = () => { setTts("idle"); setHlCharIndex(null); };
    window.speechSynthesis.speak(u);
    setTts("playing");
  }, [currentStory, lang]);

  const pauseTTS  = () => { window.speechSynthesis.pause();  setTts("paused"); };
  const resumeTTS = () => { window.speechSynthesis.resume(); setTts("playing"); };

  useEffect(() => () => window.speechSynthesis.cancel(), []);
  useEffect(() => { if (tts !== "idle") stopTTS(); }, [lang]); // eslint-disable-line

  // ── Image generation ──────────────────────────────────────────────────────
  const generateStoryImage = useCallback(async (formData) => {
    const key = process.env.REACT_APP_OPENAI_KEY || localStorage.getItem("storydust_openai_key");
    if (!key) return;
    setImageLoading(true);
    try {
      const prompt = `Children's book illustration, soft watercolor style, warm and dreamy pastel colors. A ${formData.style} bedtime story for a ${formData.age}-year-old about ${formData.interests.join(" and ")}. Magical, cozy, peaceful scene. No text or words in the image.`;
      const res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
        body: JSON.stringify({ model: "dall-e-3", prompt, n: 1, size: "1024x1024", quality: "standard" }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const url = data.data?.[0]?.url;
      if (url) setStoryImage(url);
    } catch (e) {
      console.error("Image generation error:", e);
    }
    setImageLoading(false);
  }, []);

  // ── Generate story ────────────────────────────────────────────────────────
  const generate = async () => {
    if (generating) return;
    setGenerating(true);
    setStep(5);
    setError("");
    setStoryImage(null);
    setIsFavorited(false);
    setCurrentFavId(null);
    try {
      const lessonLine = form.lesson.trim()
        ? `Moral lesson to weave in naturally: ${form.lesson}.`
        : `Include a gentle positive message about kindness or courage.`;
      const txt = await ai(
        `Write a bedtime story for a ${form.age}-year-old ${form.gender} who loves ${form.interests.join(", ")}.
Style: ${form.style}. ${lessonLine}
Format: exactly 5 paragraphs separated by a blank line. About 350 words total. Warm, calming ending. No title. No markdown. Plain text only.`
      );
      if (!txt || txt.length < 50) throw new Error("Empty story returned");
      setStories(s => ({ ...s, en: txt.trim() }));
      setStep(6);
      setConfetti(true);
      setTimeout(() => playMagicMusic(), 100);
      setTimeout(() => setConfetti(false), 4500);
      generateStoryImage(form);
    } catch (e) {
      console.error("Generate error:", e);
      const msg = e?.message || String(e);
      setError(msg.substring(0, 200) || "Something went wrong. Please try again.");
      setStep(4);
    } finally {
      setGenerating(false);
    }
  };

  // ── Translate ─────────────────────────────────────────────────────────────
  const switchLang = async (target) => {
    if (target === lang) return;
    if (target === "en") { setLang("en"); return; }
    if (stories[target]) { setLang(target); return; }
    setTranslating(true);
    setLang(target);
    try {
      const langName = target === "de"
        ? "German"
        : "Mandarin Chinese using Simplified Chinese characters";
      const translated = await ai(
        `Translate this children's bedtime story into ${langName}. Preserve paragraph breaks with blank lines between paragraphs. Keep the same warm gentle tone. Return ONLY the translated text — no title, no explanation.\n\n${stories.en}`
      );
      const hwRaw = await ai(
        `From the ${target === "de" ? "German" : "Chinese"} children's story below, list 8 to 10 vocabulary words that would be most useful for a child language learner to know.
Return ONLY a raw JSON array of strings. No markdown, no code fences, no explanation. Example: ["word1","word2"]
Story:\n${translated}`
      );
      let hw = [];
      try { const m = hwRaw.match(/\[[\s\S]*?\]/); if (m) hw = JSON.parse(m[0]); } catch {}

      let newDefs = {};
      if (hw.length > 0) {
        const defRaw = await ai(
          `For each word in this JSON array, provide a short English definition of 5 words or fewer.
Return ONLY a raw JSON object. No markdown, no code fences, no explanation. Example: {"word":"definition"}
Words: ${JSON.stringify(hw)}`
        );
        try { const m = defRaw.match(/\{[\s\S]*?\}/); if (m) newDefs = JSON.parse(m[0]); } catch {}
      }

      const normDefs = {};
      Object.entries(newDefs).forEach(([k, v]) => { normDefs[k.toLowerCase()] = v; });

      setStories(s  => ({ ...s, [target]: translated.trim() }));
      setHardWords(h => ({ ...h, [target]: hw }));
      setDefs(d      => ({ ...d, ...normDefs }));
    } catch (e) {
      console.error("Translation error:", e);
      setError("Translation failed. Please try again.");
      setLang("en");
    }
    setTranslating(false);
  };

  // ── Word tap ──────────────────────────────────────────────────────────────
  const handleTap = useCallback(async (word) => {
    const key = word.toLowerCase();
    setPopup({ word, def: defs[key] ?? null });
    if (!defs[key]) {
      try {
        const def = await ai(
          `Give a short English definition (5 words max) for the ${lang === "de" ? "German" : "Chinese"} word "${word}". Reply with ONLY the definition.`
        );
        setDefs(d => ({ ...d, [key]: def.trim() }));
        setPopup({ word, def: def.trim() });
      } catch {
        setPopup({ word, def: "Definition unavailable." });
      }
    }
  }, [defs, lang, ai]);

  // ── Favorites ─────────────────────────────────────────────────────────────
  const saveFavorites = useCallback((newFavs) => {
    setFavorites(newFavs);
    localStorage.setItem("storydust_favorites", JSON.stringify(newFavs));
  }, []);

  const toggleFavorite = useCallback(() => {
    if (isFavorited && currentFavId) {
      saveFavorites(favorites.filter(f => f.id !== currentFavId));
      setIsFavorited(false); setCurrentFavId(null);
    } else {
      const id = Date.now();
      const gender = form.gender ? `${form.gender}'s` : "";
      const newFav = {
        id, date: new Date().toISOString(),
        title: `${form.age}-year-old ${gender} story`.trim(),
        story: { ...stories }, hardWords: { ...hardWords },
        defs: { ...defs }, form: { ...form }, image: storyImage,
      };
      saveFavorites([...favorites, newFav]);
      setIsFavorited(true); setCurrentFavId(id);
    }
  }, [isFavorited, currentFavId, favorites, stories, hardWords, defs, form, storyImage, saveFavorites]);

  const loadFavorite = useCallback((fav) => {
    setStories(fav.story); setHardWords(fav.hardWords);
    setDefs(fav.defs); setForm(fav.form);
    setStoryImage(fav.image || null);
    setIsFavorited(true); setCurrentFavId(fav.id);
    setLang("en"); setStep(6); setShowFavorites(false);
    stopTTS(); setError("");
  }, [stopTTS]);

  const deleteFavorite = useCallback((id) => {
    saveFavorites(favorites.filter(f => f.id !== id));
  }, [favorites, saveFavorites]);

  const reset = () => {
    setStep(0); setStories({ en: "", de: "", zh: "" });
    setHardWords({ de: [], zh: [] }); setDefs({}); setLang("en");
    setConfetti(false); stopTTS(); setPopup(null); setError("");
    setStoryImage(null); setImageLoading(false);
    setIsFavorited(false); setCurrentFavId(null);
    setForm({ age: "", gender: "", interests: [], style: "", lesson: "" });
  };

  if (showFavorites) return (
    <FavoritesList favorites={favorites} onLoad={loadFavorite} onDelete={deleteFavorite} onClose={() => setShowFavorites(false)} />
  );

  // ── Steps ─────────────────────────────────────────────────────────────────
  if (step === 0) return (
    <Card>
      <div className="p-8">
        <h2 className="text-2xl font-black text-white mb-1">How old is your little one?</h2>
        <p className="text-purple-300 text-sm mb-6">We'll pick perfect words and themes</p>
        <input type="number" value={form.age} min={2} max={12} placeholder="Age (2–12)"
          onChange={setF("age")}
          className="w-full rounded-2xl px-5 py-4 text-white text-3xl font-black text-center outline-none focus:ring-2 focus:ring-purple-400 mb-6"
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)" }} />
        <PBtn onClick={() => setStep(1)} disabled={!form.age} className="w-full">Continue →</PBtn>

        {favorites.length > 0 && (
          <button onClick={() => setShowFavorites(true)}
            className="w-full mt-3 text-purple-300 text-sm hover:text-white transition text-center py-2">
            📚 My Story Library ({favorites.length} saved)
          </button>
        )}

        <div className="mt-3 border-t border-white/10 pt-3">
          <button onClick={() => setShowKeyInput(v => !v)}
            className="w-full text-purple-500 text-xs hover:text-purple-300 transition text-center py-1">
            ⚙️ Settings {(groqKey || anthropicKey) ? "✓" : "(add a free AI key to start)"}
          </button>
          {showKeyInput && (
            <div className="mt-2 space-y-2">
              <div>
                <p className="text-purple-400 text-xs mb-1 font-semibold">
                  Groq key <span className="text-green-400 font-normal">(free — get one at console.groq.com)</span>
                </p>
                <input type="password" value={groqKey}
                  onChange={e => { setGroqKey(e.target.value); localStorage.setItem("storydust_groq_key", e.target.value); }}
                  placeholder="gsk_... (Groq API key)"
                  className="w-full rounded-xl px-4 py-2 text-white text-xs outline-none"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)" }} />
              </div>
              <div>
                <p className="text-purple-400 text-xs mb-1 font-semibold">Anthropic key <span className="text-purple-500 font-normal">(optional, paid)</span></p>
                <input type="password" value={anthropicKey}
                  onChange={e => { setAnthropicKey(e.target.value); localStorage.setItem("storydust_anthropic_key", e.target.value); }}
                  placeholder="sk-ant-... (Anthropic API key)"
                  className="w-full rounded-xl px-4 py-2 text-white text-xs outline-none"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)" }} />
              </div>
              <div>
                <p className="text-purple-400 text-xs mb-1 font-semibold">OpenAI key <span className="text-purple-500 font-normal">(optional, for illustrations)</span></p>
                <input type="password" value={openAIKey}
                  onChange={e => { setOpenAIKey(e.target.value); localStorage.setItem("storydust_openai_key", e.target.value); }}
                  placeholder="sk-... (OpenAI API key)"
                  className="w-full rounded-xl px-4 py-2 text-white text-xs outline-none"
                  style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)" }} />
              </div>
              <p className="text-purple-500 text-xs text-center">All keys stored locally on this device only</p>
            </div>
          )}
        </div>
      </div>
      <Progress s={1} total={5} />
    </Card>
  );

  if (step === 1) return (
    <Card>
      <div className="p-8">
        <h2 className="text-2xl font-black text-white mb-1">Tell us about your child</h2>
        <p className="text-purple-300 text-sm mb-6">We'll use the right pronouns</p>
        <div className="grid grid-cols-3 gap-3 mb-6">
          {["boy","girl","other"].map(g => (
            <ChoiceBtn key={g} selected={form.gender === g} onClick={() => setForm(f => ({ ...f, gender: g }))}>{g}</ChoiceBtn>
          ))}
        </div>
        <div className="flex gap-3">
          <GBtn onClick={() => setStep(0)}>← Back</GBtn>
          <PBtn onClick={() => setStep(2)} disabled={!form.gender} className="flex-1">Continue →</PBtn>
        </div>
      </div>
      <Progress s={2} total={5} />
    </Card>
  );

  if (step === 2) return (
    <Card wide>
      <div className="p-8">
        <h2 className="text-2xl font-black text-white mb-1">What does your child love?</h2>
        <p className="text-purple-300 text-sm mb-6">Pick 1–3 things that spark their imagination</p>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {INTERESTS.map(i => {
            const sel = form.interests.includes(i);
            return (
              <button key={i}
                onClick={() => setForm(f => ({ ...f, interests: sel ? f.interests.filter(x => x !== i) : [...f.interests, i] }))}
                className="py-2.5 px-2 rounded-xl font-medium text-sm text-white text-center transition-all active:scale-95"
                style={{ background: sel ? "linear-gradient(135deg,#7c3aed,#db2777)" : "rgba(255,255,255,0.07)", border: `1px solid ${sel ? "transparent" : "rgba(255,255,255,0.12)"}` }}>
                {i}
              </button>
            );
          })}
        </div>
        <div className="flex gap-3">
          <GBtn onClick={() => setStep(1)}>← Back</GBtn>
          <PBtn onClick={() => setStep(3)} disabled={!form.interests.length} className="flex-1">Continue →</PBtn>
        </div>
      </div>
      <Progress s={3} total={5} />
    </Card>
  );

  if (step === 3) return (
    <Card>
      <div className="p-8">
        <h2 className="text-2xl font-black text-white mb-1">What kind of story?</h2>
        <p className="text-purple-300 text-sm mb-6">Choose the tone that fits bedtime best</p>
        <div className="space-y-2 mb-6">
          {STYLES.map(s => (
            <button key={s.value}
              onClick={() => setForm(f => ({ ...f, style: s.value }))}
              className="w-full flex items-center gap-4 py-3 px-5 rounded-2xl transition-all text-left active:scale-95"
              style={{ background: form.style === s.value ? "linear-gradient(135deg,#7c3aed,#db2777)" : "rgba(255,255,255,0.07)", border: `1px solid ${form.style === s.value ? "transparent" : "rgba(255,255,255,0.12)"}` }}>
              <span className="text-2xl">{s.emoji}</span>
              <div>
                <div className="font-bold text-white text-sm">{s.label}</div>
                <div className="text-purple-300 text-xs">{s.desc}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <GBtn onClick={() => setStep(2)}>← Back</GBtn>
          <PBtn onClick={() => setStep(4)} disabled={!form.style} className="flex-1">Continue →</PBtn>
        </div>
      </div>
      <Progress s={4} total={5} />
    </Card>
  );

  if (step === 4) return (
    <Card>
      <div className="p-8">
        <h2 className="text-2xl font-black text-white mb-1">Any lesson to include?</h2>
        <p className="text-purple-300 text-sm mb-6">Optional — leave blank for a surprise moral</p>
        {error && (
          <div className="mb-4 text-red-300 text-sm rounded-xl px-4 py-3"
            style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)" }}>
            ⚠️ {error}
          </div>
        )}
        <textarea value={form.lesson} onChange={setF("lesson")}
          placeholder="e.g. Being kind to others, sharing is caring… (optional)"
          rows={4}
          className="w-full rounded-2xl px-5 py-4 text-white outline-none resize-none text-base focus:ring-2 focus:ring-purple-400"
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.9)" }} />
        <div className="flex gap-3 mt-4">
          <GBtn onClick={() => setStep(3)}>← Back</GBtn>
          <PBtn onClick={generate} disabled={generating} className="flex-1">
            {generating ? "Creating…" : "✨ Create Story"}
          </PBtn>
        </div>
      </div>
      <Progress s={5} total={5} />
    </Card>
  );

  if (step === 5) return (
    <Card>
      <div className="p-12 text-center">
        <div className="text-6xl mb-4" style={{ animation: "tw 1s infinite alternate" }}>🌙</div>
        <h2 className="text-2xl font-black text-white mb-2">Weaving your story…</h2>
        <p className="text-purple-300 mb-8">Our storytelling magic is at work</p>
        <div className="flex justify-center gap-2">
          {["#a78bfa","#f472b6","#fbbf24"].map((c, i) => (
            <div key={i} className="w-3 h-3 rounded-full animate-bounce"
              style={{ background: c, animationDelay: `${i*.2}s` }} />
          ))}
        </div>
      </div>
    </Card>
  );

  // Step 6 — Story view
  return (
    <Card wide>
      <div className="relative">
        <Confetti active={confetti} />
        {popup && <WordPopup word={popup.word} def={popup.def} lang={lang} onClose={() => setPopup(null)} />}

        {/* Header */}
        <div className="p-5 pb-4"
          style={{ background: "linear-gradient(135deg,rgba(124,58,237,0.35),rgba(219,39,119,0.35))", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <div>
              <GradText className="text-xl font-black block">Your Bedtime Story</GradText>
              <p className="text-purple-300 text-xs">Sweet dreams await ✨</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={toggleFavorite}
                className="w-9 h-9 rounded-full flex items-center justify-center text-lg transition active:scale-90"
                style={{
                  background: isFavorited ? "rgba(251,191,36,0.2)" : "rgba(255,255,255,0.08)",
                  border: isFavorited ? "1px solid rgba(251,191,36,0.5)" : "1px solid rgba(255,255,255,0.15)"
                }}
                title={isFavorited ? "Remove from library" : "Save to library"}>
                {isFavorited ? "♥" : "♡"}
              </button>
              <button onClick={() => setShowFavorites(true)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-base transition active:scale-90"
                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}
                title="My Story Library">📚</button>
              <div className="flex gap-1 rounded-2xl p-1" style={{ background: "rgba(0,0,0,0.3)" }}>
                {LANGS.map(l => (
                  <button key={l.code} onClick={() => switchLang(l.code)} disabled={translating}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 disabled:opacity-50 active:scale-95"
                    style={{ background: lang === l.code ? "linear-gradient(135deg,#7c3aed,#db2777)" : "transparent", color: "white" }}>
                    {l.flag} {l.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {translating && (
            <div className="flex items-center gap-2 text-yellow-300 text-xs py-1">
              <div className="w-3 h-3 border-2 border-yellow-300 border-t-transparent rounded-full animate-spin" />
              Translating & building word list…
            </div>
          )}
          {!translating && lang !== "en" && activeHW.length > 0 && (
            <p className="text-yellow-300 text-xs">
              💡 Tap any <span className="border-b-2 border-dotted border-yellow-400">underlined word</span> for its English meaning
            </p>
          )}
          {error && <p className="text-red-300 text-xs mt-1">⚠️ {error}</p>}
        </div>

        {/* Story illustration */}
        {(storyImage || imageLoading) && (
          <div className="px-6 pt-5">
            {imageLoading && !storyImage && (
              <div className="w-full h-36 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div className="text-center">
                  <div className="text-2xl animate-spin inline-block mb-1">⭐</div>
                  <p className="text-purple-300 text-xs">Painting your illustration…</p>
                </div>
              </div>
            )}
            {storyImage && (
              <img src={storyImage} alt="Story illustration"
                className="w-full rounded-2xl object-cover" style={{ maxHeight: 260 }}
                onError={e => { e.target.style.display = "none"; }} />
            )}
          </div>
        )}

        {/* Story text */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 380 }}>
          {translating
            ? <div className="text-center py-10">
                <div className="text-4xl animate-spin inline-block">⭐</div>
                <p className="text-purple-300 mt-3 text-sm">Translating your story…</p>
              </div>
            : <StoryText text={currentStory} lang={lang} hardSet={hardSet}
                onTap={handleTap} hlCharIndex={hlCharIndex} />
          }
        </div>

        {/* Glossary */}
        {!translating && lang !== "en" && activeHW.length > 0 && (
          <div className="px-6">
            <Glossary words={activeHW} defs={defs} lang={lang} />
          </div>
        )}

        {/* Playback controls */}
        <div className="px-6 pb-4">
          <div className="flex items-center gap-3 rounded-2xl p-3"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <span className="text-purple-300 text-xs font-bold uppercase tracking-widest flex-1">
              {tts === "playing" ? "🔊 Reading aloud…" : tts === "paused" ? "⏸ Paused" : "🎙 Read Aloud"}
            </span>
            {tts === "idle" && (
              <button onClick={startTTS}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg active:scale-90 transition"
                style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>▶</button>
            )}
            {tts === "playing" && <>
              <button onClick={pauseTTS}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white active:scale-90 transition"
                style={{ background: "rgba(255,255,255,0.15)" }}>⏸</button>
              <button onClick={stopTTS}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white active:scale-90 transition"
                style={{ background: "rgba(255,255,255,0.1)" }}>⏹</button>
            </>}
            {tts === "paused" && <>
              <button onClick={resumeTTS}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg active:scale-90 transition"
                style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>▶</button>
              <button onClick={stopTTS}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white active:scale-90 transition"
                style={{ background: "rgba(255,255,255,0.1)" }}>⏹</button>
            </>}
          </div>
        </div>

        <div className="px-6 pb-6">
          <PBtn onClick={reset} className="w-full">✨ Create Another Story</PBtn>
        </div>
      </div>
    </Card>
  );
}
