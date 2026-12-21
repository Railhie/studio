"use client";
import { useEffect, useState } from "react";
import Preview from "@/components/Preview";

const DURATION_PRESETS = [
  { label: "30s", seconds: 30 },
  { label: "40s", seconds: 40 },
  { label: "1 min (60s)", seconds: 60 },
  { label: "90s", seconds: 90 },
  { label: "2 min (120s)", seconds: 120 },
];

const LANGUAGES = [
  "English",
  "Tagalog",
  "Taglish",
  "Korean",
  "Japanese",
  "Spanish",
  "Indonesian",
  "Hindi",
];

const VOICE_OPTIONS = {
  English: [
    { id: "en-US-AndrewNeural", label: "Andrew (Male, US)" },
    { id: "en-US-AvaNeural", label: "Ava (Female, US)" },
    { id: "en-GB-RyanNeural", label: "Ryan (Male, UK)" },
    { id: "en-GB-SoniaNeural", label: "Sonia (Female, UK)" },
  ],
  Tagalog: [
    { id: "fil-PH-BlessicaNeural", label: "Blessica (Female)" },
    { id: "fil-PH-AngeloNeural", label: "Angelo (Male)" },
    { id: "gendesu", label: "Gendesu" },
  ],
  Taglish: [
    { id: "fil-PH-AngeloNeural", label: "Angelo (Male)" },
    { id: "fil-PH-BlessicaNeural", label: "Blessica (Female)" },
    { id: "gendesu", label: "Gendesu" },
  ],
  Korean: [
    { id: "ko-KR-SunHiNeural", label: "SunHi (Female)" },
    { id: "ko-KR-InJoonNeural", label: "InJoon (Male)" },
  ],
  Japanese: [
    { id: "ja-JP-NanamiNeural", label: "Nanami (Female)" },
    { id: "ja-JP-KeitaNeural", label: "Keita (Male)" },
  ],
  Spanish: [
    { id: "es-ES-ElviraNeural", label: "Elvira (Female, Spain)" },
    { id: "es-MX-JorgeNeural", label: "Jorge (Male, Mexico)" },
  ],
  Indonesian: [
    { id: "id-ID-GadisNeural", label: "Gadis (Female)" },
    { id: "id-ID-ArdiNeural", label: "Ardi (Male)" },
  ],
  Hindi: [
    { id: "hi-IN-SwaraNeural", label: "Swara (Female)" },
    { id: "hi-IN-MadhurNeural", label: "Madhur (Male)" },
  ],
};

export default function Home() {
  const [data, setData] = useState(null);
  const [style, setStyle] = useState(null);
  const [niche, setNiche] = useState(null);
  const [custom, setCustom] = useState("");
  const [language, setLanguage] = useState("English");
  const [customLanguage, setCustomLanguage] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(40);
  const [clipSeconds, setClipSeconds] = useState(10);
  const [resolution, setResolution] = useState("360p");
  const [suggestions, setSuggestions] = useState([]);
  const [previousTitles, setPreviousTitles] = useState([]);
  const [picked, setPicked] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [voices, setVoices] = useState({});
  const [voiceLoading, setVoiceLoading] = useState({});
  const [selectedVoice, setSelectedVoice] = useState("en-US-AndrewNeural");

  function chooseLanguage(lang) {
    setLanguage(lang);
    const opts = VOICE_OPTIONS[lang];
    if (opts && opts.length > 0) {
      setSelectedVoice(opts[0].id);
    }
  }

  async function generateVoice(text, keyId, sceneId) {
    if (!text) return;
    setVoiceLoading((prev) => ({ ...prev, [keyId]: true }));
    setError("");
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          language: plan?.language || activeLanguage,
          voice: selectedVoice,
          sceneId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Voice generation failed");
      setVoices((prev) => ({ ...prev, [keyId]: json.url }));
    } catch (e) {
      setError(e.message);
    }
    setVoiceLoading((prev) => ({ ...prev, [keyId]: false }));
  }

  const activeLanguage = language === "Other" ? (customLanguage.trim() || "English") : language;

  useEffect(() => {
    fetch("/api/niches").then((r) => r.json()).then(setData)
      .catch(() => setError("Hindi ma-load ang niches.json"));
  }, []);

  function chooseStyle(s) {
    setStyle(s);
    setNiche(null);
    setSuggestions([]);
    setPreviousTitles([]);
    setPicked(null);
    setPlan(null);
    setError("");
  }

  function chooseNiche(n) {
    setNiche(n);
    setSuggestions([]);
    setPreviousTitles([]);
    setPicked(null);
    setPlan(null);
    setError("");
    if (n.id !== "custom") {
      getSuggestions(n, []);
    }
  }

  async function getSuggestions(overrideNiche = null, overridePrevTitles = null) {
    const targetNiche = overrideNiche || niche;
    const prevTitles = overridePrevTitles !== null ? overridePrevTitles : previousTitles;
    if (!targetNiche) return;

    setLoading(true); setError(""); setSuggestions([]); setPicked(null); setPlan(null);
    try {
      const res = await fetch(`/api/suggest?t=${Date.now()}`, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: style.id,
          nicheId: targetNiche.id,
          customNiche: custom,
          language: activeLanguage,
          previousTitles: prevTitles,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "May error");
      setSuggestions(json.suggestions);
      setPreviousTitles((prev) => [
        ...new Set([...prev, ...json.suggestions.map((s) => s.title)]),
      ].slice(-18));
    } catch (e) { setError(e.message); }
    setLoading(false);
  }

  async function generateAll() {
    setGenerating(true); setError(""); setPlan(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleId: style.id,
          nicheName: niche.id === "custom" ? custom : niche.name,
          story: suggestions[picked],
          language: activeLanguage,
          durationSeconds,
          clipSeconds,
          resolution,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "May error");
      setPlan(json.plan);
    } catch (e) { setError(e.message); }
    setGenerating(false);
  }

  function copyText(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  if (!data) return <main className="wrap">{error || "Loading..."}</main>;

  const nicheList = data.niches.filter((n) => n.styles.includes(style?.id));
  const canSuggest = niche && (niche.id !== "custom" || custom.trim());

  const stepNow = plan ? 5 : picked !== null ? 4 : suggestions.length > 0 ? 3 : niche ? 2 : style ? 2 : 1;
  const pillClass = (n) => "step-pill " + (stepNow > n ? "done" : stepNow === n ? "now" : "");

  return (
    <main className="wrap">
      <h1 className="title">AI Studio</h1>
      <p className="subtitle">Gumawa ng vertical video (1080x1920) mula sa isang idea.</p>

      <div className="steps">
        <div className={pillClass(1)}><b>STEP 1</b>Style</div>
        <div className={pillClass(2)}><b>STEP 2</b>Niche</div>
        <div className={pillClass(3)}><b>STEP 3</b>Story</div>
        <div className={pillClass(4)}><b>STEP 4</b>Generate</div>
      </div>

      <div className="card">
        <h3>Piliin ang Style</h3>
        <div className="chips">
          {data.styles.map((s) => (
            <button key={s.id} className={"chip " + (style?.id === s.id ? "active" : "")} onClick={() => chooseStyle(s)}>
              {s.name}
            </button>
          ))}
        </div>
        {style && <p className="hint">{style.description}</p>}
      </div>

      {style && (
        <div className="card">
          <h3>Piliin ang Language & Niche</h3>

          <div className="label" style={{ marginBottom: 6 }}>Language</div>
          <div className="chips" style={{ marginBottom: 12 }}>
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                className={"chip " + (language === lang ? "active" : "")}
                onClick={() => chooseLanguage(lang)}
              >
                {lang}
              </button>
            ))}
            <button
              className={"chip " + (language === "Other" ? "active" : "")}
              onClick={() => setLanguage("Other")}
            >
              + Other
            </button>
          </div>
          {language === "Other" && (
            <input
              className="input"
              style={{ marginBottom: 12 }}
              value={customLanguage}
              onChange={(e) => setCustomLanguage(e.target.value)}
              maxLength={40}
              placeholder="Type any language (e.g. French, Vietnamese, Bisaya)..."
            />
          )}

          <div className="label" style={{ marginBottom: 6 }}>AI Voice</div>
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid #ccc", marginBottom: 12 }}
          >
            {(VOICE_OPTIONS[language] || VOICE_OPTIONS.English).map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>

          <div className="label" style={{ marginBottom: 6 }}>Niche (auto-generates 3 random stories on click)</div>
          <div className="chips">
            {nicheList.map((n) => (
              <button key={n.id} className={"chip " + (niche?.id === n.id ? "active" : "")} onClick={() => chooseNiche(n)}>
                {n.name}
              </button>
            ))}
            {data.allowCustomNiche && (
              <button className={"chip " + (niche?.id === "custom" ? "active" : "")}
                onClick={() => chooseNiche({ id: "custom", name: "Custom" })}>
                + Custom niche
              </button>
            )}
          </div>
          {niche?.id === "custom" && (
            <input className="input" value={custom} onChange={(e) => setCustom(e.target.value)}
              maxLength={200} placeholder="I-type ang sarili mong niche..." />
          )}
          {niche && niche.hint && <p className="hint">{niche.hint}</p>}
          {niche && (
            <button className="btn green" disabled={!canSuggest || loading} onClick={() => getSuggestions()}>
              {loading ? `Nag-iisip si Gemini (${activeLanguage})...` : `Bigyan ako ng 3 random story ideas (${activeLanguage})`}
            </button>
          )}
        </div>
      )}

      {error && <div className="error"><b>Error:</b> {error}</div>}

      {suggestions.length > 0 && (
        <div className="card">
          <h3>Pumili ng 1 story</h3>
          <div className="grid">
            {suggestions.map((s, i) => (
              <div key={i} className={"story " + (picked === i ? "picked" : "")} onClick={() => setPicked(i)}>
                <h4>{i + 1}. {s.title}</h4>
                <span className="mood">{s.mood}</span>
                <p>{s.description}</p>

                <div className="label">Characters</div>
                <div className="small">{(s.characters || []).join(" • ")}</div>

                <div className="label">Locations</div>
                <div className="small">{(s.locations || []).join(" • ")}</div>

                <div className="label">Colors</div>
                <div className="swatches">
                  {(s.palette || []).filter((c) => /^#[0-9a-fA-F]{6}$/.test(c)).map((c) => (
                    <span key={c} title={c} className="swatch" style={{ background: c }} />
                  ))}
                </div>
                <div className="vstyle">{s.visualStyle}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 18 }}>
            <div className="label">Total Video Duration</div>
            <div className="chips" style={{ marginTop: 6, marginBottom: 10 }}>
              {DURATION_PRESETS.map((p) => (
                <button
                  key={p.seconds}
                  className={"chip " + (durationSeconds === p.seconds ? "active" : "")}
                  onClick={() => setDurationSeconds(p.seconds)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <label className="small">
                Custom Total (10–180s):{" "}
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Math.max(10, Math.min(180, Number(e.target.value) || 40)))}
                  style={{ width: 70, padding: "5px 8px", borderRadius: 6, border: "1px solid #ccc" }}
                />
              </label>
              <label className="small">
                Clip Length (s):{" "}
                <select
                  value={clipSeconds}
                  onChange={(e) => setClipSeconds(Number(e.target.value))}
                  style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #ccc" }}
                >
                  <option value={10}>10s (default)</option>
                  <option value={8}>8s</option>
                  <option value={6}>6s</option>
                  <option value={4}>4s</option>
                </select>
              </label>
              <label className="small">
                Resolution:{" "}
                <select
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #ccc" }}
                >
                  <option value="360p">360p (save credits)</option>
                  <option value="480p">480p</option>
                  <option value="720p">720p</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      )}

      {plan && (
        <div className="card">
          <h3>Nagawa na: {plan.title}</h3>
          <p className="hint">
            Hook: "{plan.hook}" • Language: {plan.language || activeLanguage} • {plan.scenes.length} scenes • {plan.totalSeconds}s total • {plan.clipSeconds || 10}s clips @ {plan.resolution || "360p"}
          </p>

          {plan.hook && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <button
                className="chip"
                disabled={!!voiceLoading["hook"]}
                onClick={() => generateVoice(plan.hook, "hook", "hook")}
              >
                {voiceLoading["hook"] ? "Generating Hook Voice..." : "🔊 Generate Hook AI Voice"}
              </button>
              {voices["hook"] && (
                <>
                  <audio controls src={voices["hook"]} style={{ height: 32 }} />
                  <a className="chip" href={voices["hook"]} download style={{ textDecoration: "none" }}>
                    Download Hook MP3
                  </a>
                </>
              )}
            </div>
          )}

          {plan.masterPrompt && (
            <div style={{ margin: "14px 0", padding: 14, borderRadius: 10, background: "rgba(0,0,0,0.06)", borderLeft: "4px solid #148f85" }}>
              <div className="label" style={{ marginBottom: 4 }}>Master Prompt (Style Lock for Google Flow)</div>
              <div style={{ fontSize: 13.5, marginBottom: 8 }}>{plan.masterPrompt}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="chip" onClick={() => copyText(plan.masterPrompt, "master")}>
                  {copiedId === "master" ? "Copied Master Prompt!" : "Copy Master Prompt"}
                </button>
                <a className="chip" href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                  Open Google Flow ↗
                </a>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "center", margin: "18px 0" }}>
            <Preview plan={plan} />
          </div>
          <p className="hint" style={{ textAlign: "center", marginTop: 0 }}>Pindutin ang video para mag-play. Remotion ito, nagdo-drawing mismo sa browser.</p>

          <div className="label">Characters</div>
          <div className="chips" style={{ marginBottom: 14 }}>
            {plan.characters.map((c) => (
              <span key={c.id} className="chip">
                <span className="dot" style={{ background: c.color }} /> {c.name} ({c.hat}, {c.prop})
              </span>
            ))}
          </div>

          <div className="label">Scenes: Step 1 Text-to-Image → Step 2 Frame-to-Video ({plan.clipSeconds || 10}s @ {plan.resolution || "360p"})</div>
          {plan.scenes.map((s) => (
            <div key={s.id} className="scene">
              <b>#{s.id} • {s.seconds}s • {s.background.sky}</b>
              <div>"{s.subtitle}"</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 6, marginBottom: 4 }}>
                <button
                  className="chip"
                  disabled={!!voiceLoading[`scene-${s.id}`]}
                  onClick={() => generateVoice(s.subtitle, `scene-${s.id}`, `scene_${s.id}`)}
                >
                  {voiceLoading[`scene-${s.id}`] ? "Generating Voice..." : "🔊 Generate AI Voice"}
                </button>
                {voices[`scene-${s.id}`] && (
                  <>
                    <audio controls src={voices[`scene-${s.id}`]} style={{ height: 32 }} />
                    <a className="chip" href={voices[`scene-${s.id}`]} download style={{ textDecoration: "none" }}>
                      Download MP3
                    </a>
                  </>
                )}
              </div>
              <div className="small">
                {s.cast.map((a) => plan.characters.find((c) => c.id === a.characterId)?.name + ": " + a.pose + "/" + a.expression).join("  |  ")}
              </div>

              {s.imagePrompt && (
                <div style={{ marginTop: 8, padding: 10, borderRadius: 8, background: "rgba(20,143,133,0.08)", fontSize: 13 }}>
                  <div style={{ marginBottom: 6 }}><b>1. Text-to-Image Prompt (Starting Frame):</b> {s.imagePrompt}</div>
                  <button className="chip" onClick={() => copyText(s.imagePrompt, `img-${s.id}`)}>
                    {copiedId === `img-${s.id}` ? "Copied Image Prompt!" : "Copy Image Prompt"}
                  </button>
                </div>
              )}

              {s.frameToVideoPrompt && (
                <div style={{ marginTop: 8, padding: 10, borderRadius: 8, background: "rgba(0,0,0,0.06)", fontSize: 13 }}>
                  <div style={{ marginBottom: 6 }}><b>2. Frame-to-Video Prompt ({plan.clipSeconds || 10}s @ {plan.resolution || "360p"}):</b> {s.frameToVideoPrompt}</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="chip" onClick={() => copyText(s.frameToVideoPrompt, `vid-${s.id}`)}>
                      {copiedId === `vid-${s.id}` ? "Copied Video Prompt!" : "Copy Frame-to-Video Prompt"}
                    </button>
                    <a className="chip" href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                      Open Google Flow ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          ))}
          <p className="hint">Na-save sa <code>output/project.json</code>. Patakbuhin ang <code>python auto_flow.py full</code> para automatic mag-prompt, mag-download ng frame, at mag-upload sa Frame-to-Video.</p>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="bar">
          <div className="bar-inner">
            <span className="small">
              {picked === null ? "Pumili muna ng story sa itaas." : `Napili: ${suggestions[picked].title} (${activeLanguage} • ${durationSeconds}s • ${clipSeconds}s clips @ ${resolution})`}
            </span>
            <button className="btn" disabled={picked === null || generating} onClick={generateAll}>
              {generating ? "Gumagawa si Gemini..." : "Generate All"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
