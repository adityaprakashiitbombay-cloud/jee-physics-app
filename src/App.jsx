import { useState, useEffect, useCallback, memo } from "react";
import { fallbackQuestions } from './fallbackData';

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const CHAPTERS = [
  { id: 1,  name: "Units & Dimensions",    emoji: "📐", color: "#818CF8" },
  { id: 2,  name: "Kinematics",            emoji: "🏃", color: "#34D399" },
  { id: 3,  name: "Laws of Motion",        emoji: "⚙️", color: "#F472B6" },
  { id: 4,  name: "Work, Energy & Power",  emoji: "⚡", color: "#FBBF24" },
  { id: 5,  name: "Rotational Motion",     emoji: "🔄", color: "#60A5FA" },
  { id: 6,  name: "Gravitation",           emoji: "🪐", color: "#A78BFA" },
  { id: 7,  name: "Fluid Mechanics",       emoji: "💧", color: "#22D3EE" },
  { id: 8,  name: "Thermal Physics",       emoji: "🌡️", color: "#FB923C" },
  { id: 9,  name: "Oscillations",          emoji: "〰️", color: "#4ADE80" },
  { id: 10, name: "Waves",                 emoji: "🌊", color: "#38BDF8" },
];

const LEVELS = [
  {
    id: "concept", num: 1, label: "Concept Understanding", short: "Concept", icon: "◎", color: "#34D399", qCount: 15, desc: "15 questions · Basic to moderate",
    promptFn: (ch) => `You are a JEE Class 11 Physics expert. Generate exactly 15 concept-understanding questions for the chapter "${ch.name}". STRICT RULE: ONLY use concepts from "${ch.name}" (Chapter ${ch.id}). Return ONLY a valid JSON array with exactly 15 objects: [{"q":"...","options":["(A)...","(B)...","(C)...","(D)..."],"answer":"(A)...","concept":"2-3 sentence explanation.","difficulty":1}] Set "difficulty" 1–15 matching question number.`
  },
  {
    id: "mains", num: 2, label: "JEE Mains PYQ-style", short: "JEE Mains", icon: "◈", color: "#60A5FA", qCount: 10, desc: "10 questions · PYQ pattern",
    promptFn: (ch) => `You are a JEE Mains expert. Generate exactly 10 JEE Mains style questions for "${ch.name}". STRICT RULE: ONLY use concepts from "${ch.name}" (Chapter ${ch.id}). Mimic actual JEE Mains format. Return ONLY a valid JSON array with exactly 10 objects: [{"q":"...","options":["(A)...","(B)...","(C)...","(D)..."],"answer":"(B)...","concept":"Explain the JEE Mains trick/concept.","difficulty":1}] Set "difficulty" 1–10.`
  },
  {
    id: "advanced", num: 3, label: "JEE Advanced", short: "JEE Adv", icon: "◆", color: "#FBBF24", qCount: 5, desc: "5 questions · Advanced difficulty",
    promptFn: (ch) => `You are a JEE Advanced expert. Generate exactly 5 JEE Advanced-style questions for "${ch.name}". STRICT RULE: ONLY use concepts from "${ch.name}" (Chapter ${ch.id}). High difficulty. Return ONLY a valid JSON array with exactly 5 objects: [{"q":"...","options":["(A)...","(B)...","(C)...","(D)..."],"answer":"(C)...","concept":"Detailed explanation of advanced concept.","difficulty":1}] Set "difficulty" 1–5.`
  },
  {
    id: "misc", num: 4, label: "Miscellaneous", short: "Misc", icon: "⊛", color: "#F472B6", qCount: 10, desc: "10 questions · Mixed within chapter",
    promptFn: (ch) => `You are a JEE Physics expert. Generate exactly 10 miscellaneous questions covering various sub-topics within "${ch.name}". STRICT RULE: ONLY use concepts from "${ch.name}" (Chapter ${ch.id}). Mix types. Return ONLY a valid JSON array with exactly 10 objects: [{"q":"...","options":["(A)...","(B)...","(C)...","(D)..."],"answer":"(D)...","concept":"Explain sub-topic tested.","difficulty":1}] Set "difficulty" 1–10.`
  },
  {
    id: "extreme", num: 5, label: "Extreme Challenge", short: "Extreme", icon: "▲", color: "#F87171", qCount: 5, desc: "5 questions · Thinking + Concept + Maths",
    promptFn: (ch) => `You are the hardest JEE Advanced question setter. Generate exactly 5 EXTREME difficulty questions for "${ch.name}". STRICT RULE: ONLY use concepts from "${ch.name}" (Chapter ${ch.id}). Top 0.1% difficulty. Return ONLY a valid JSON array with exactly 5 objects: [{"q":"...","options":["(A)...","(B)...","(C)...","(D)..."],"answer":"(A)...","concept":"Deep explanation of core insight and math derivation.","difficulty":1}] Set "difficulty" 1–5.`
  },
];

// ─── STORAGE ─────────────────────────────────────────────────────────────────

const load = () => {
  try { const r = localStorage.getItem("jpp_v4"); return r ? JSON.parse(r) : {}; }
  catch { return {}; }
};
const save = (s) => {
  try { localStorage.setItem("jpp_v4", JSON.stringify(s)); } catch {}
};

// ─── UTILS & SMALL COMPONENTS ────────────────────────────────────────────────

const extractJSON = (text) => {
  const match = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!match) throw new Error("Failed to extract valid JSON array from API response.");
  return JSON.parse(match[0]);
};

const Stars = memo(({ value, onChange, size = 18 }) => {
  const [hov, setHov] = useState(0);
  return (
    <span style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n}
          onMouseEnter={() => onChange && setHov(n)}
          onMouseLeave={() => onChange && setHov(0)}
          onClick={() => onChange && onChange(n)}
          style={{
            fontSize: size, cursor: onChange ? "pointer" : "default",
            color: n <= (hov || value) ? "#FBBF24" : "rgba(255,255,255,0.1)",
            display: "inline-block",
            transition: "color 0.15s ease, transform 0.15s cubic-bezier(0.34,1.56,0.64,1)",
            transform: onChange && n <= hov ? "scale(1.3)" : "scale(1)",
          }}>★</span>
      ))}
    </span>
  );
});

const Tag = memo(({ children, color, bg }) => (
  <span style={{
    fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20,
    color: color, background: bg || color + "18",
    border: `1px solid ${color}33`, whiteSpace: "nowrap",
  }}>{children}</span>
));

const Pill = memo(({ children, active, color, onClick }) => (
  <button onClick={onClick} className={active ? "pulse-subtle" : ""} style={{
    padding: "6px 14px", borderRadius: 20, border: `1px solid`,
    borderColor: active ? color + "88" : "rgba(255,255,255,0.07)",
    background: active ? color + "18" : "rgba(255,255,255,0.02)",
    color: active ? color : "#6B7280",
    fontWeight: active ? 700 : 500, fontSize: 13,
    cursor: "pointer", transition: "all 0.25s cubic-bezier(0.4,0,0.2,1)", fontFamily: "inherit",
    boxShadow: active ? `0 0 16px ${color}22` : "none",
  }}>{children}</button>
));

// ─── SLIDE MODAL ─────────────────────────────────────────────────────────────

function SlideModal({ qIdx, total, onDone }) {
  const [solved, setSolved] = useState(null);
  const [stars, setStars] = useState(0);
  const [vis, setVis] = useState(false);
  
  useEffect(() => { 
    const t = requestAnimationFrame(() => setVis(true)); 
    return () => cancelAnimationFrame(t);
  }, []);

  const close = (data) => {
    setVis(false);
    setTimeout(() => onDone(data), 250); // Matches CSS transition
  };

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 999,
      background: "rgba(3,7,18,0.85)", backdropFilter: "blur(12px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      opacity: vis ? 1 : 0, transition: "opacity 0.25s ease-out",
    }}>
      <div style={{
        background: "#111827", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 24, padding: "32px 28px", width: "min(400px, 90vw)",
        transform: vis ? "translate3d(0,0,0) scale(1)" : "translate3d(0,30px,0) scale(0.95)",
        transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1)",
        boxShadow: "0 40px 80px rgba(0,0,0,0.8)",
      }}>
        <div style={{ fontSize: 12, color: "#9CA3AF", marginBottom: 6, fontWeight: 600 }}>
          Question {qIdx + 1} of {total}
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#F9FAFB", marginBottom: 24, lineHeight: 1.3 }}>
          Did you solve it accurately?
        </div>

        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          {[
            { v: true,  label: "✓ Solved", c: "#34D399" },
            { v: false, label: "✗ Skipped/Failed", c: "#F87171" },
          ].map(o => (
            <button key={String(o.v)} onClick={() => setSolved(o.v)} style={{
              flex: 1, padding: "12px 8px", borderRadius: 12,
              border: `1.5px solid ${solved === o.v ? o.c : "rgba(255,255,255,0.08)"}`,
              background: solved === o.v ? o.c + "1A" : "rgba(255,255,255,0.03)",
              color: solved === o.v ? o.c : "#9CA3AF",
              fontWeight: 700, fontSize: 14, cursor: "pointer",
              transition: "all 0.2s ease", fontFamily: "inherit",
            }}>{o.label}</button>
          ))}
        </div>

        <div style={{ marginBottom: 28, opacity: solved !== null ? 1 : 0.4, transition: "opacity 0.2s" }}>
          <div style={{ fontSize: 13, color: "#9CA3AF", marginBottom: 10, fontWeight: 500 }}>
            Rate specific difficulty:
          </div>
          <Stars value={stars} onChange={solved !== null ? setStars : undefined} size={28} />
          {stars > 0 && (
            <span style={{ fontSize: 13, color: "#FBBF24", marginLeft: 12, fontWeight: 600, animation: "fadeIn 0.2s" }}>
              {["","Very Easy","Easy","Medium","Hard","JEE Adv Level"][stars]}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => close(null)} style={{
            flex: 1, padding: "12px", borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.1)", background: "transparent",
            color: "#9CA3AF", cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "inherit",
            transition: "background 0.2s"
          }}>Skip Entry</button>
          <button onClick={() => close({ solved, stars })} disabled={solved === null} style={{
            flex: 2, padding: "12px", borderRadius: 12, border: "none",
            background: solved === null ? "rgba(99,102,241,0.2)" : "linear-gradient(135deg,#6366F1,#8B5CF6)",
            color: solved === null ? "#6B7280" : "#fff",
            fontWeight: 700, fontSize: 14,
            cursor: solved === null ? "not-allowed" : "pointer",
            transition: "all 0.2s", fontFamily: "inherit",
            boxShadow: solved === null ? "none" : "0 8px 20px rgba(99,102,241,0.3)",
          }}>Confirm & Proceed →</button>
        </div>
      </div>
    </div>
  );
}

// ─── QUESTION CARD ────────────────────────────────────────────────────────────

const QuestionCard = memo(({ q, qIdx, total, chColor, qData, onDataChange, onPrev, onNext }) => {
  const [tab, setTab] = useState("q");
  const [showAns, setShowAns] = useState(false);
  const [modal, setModal] = useState(null);
  const [animClass, setAnimClass] = useState("slide-in-right");

  useEffect(() => { 
    setTab("q"); 
    setShowAns(false); 
  }, [qIdx]);

  const triggerTransition = (dir) => {
    setModal(null);
    setAnimClass(dir === "next" ? "slide-out-left" : "slide-out-right");
    setTimeout(() => {
      dir === "next" ? onNext() : onPrev();
      setAnimClass(dir === "next" ? "slide-in-right" : "slide-in-left");
    }, 250);
  };

  const handleModalDone = (data, dir) => {
    if (data) onDataChange({ solved: data.solved, stars: data.stars });
    triggerTransition(dir);
  };

  const diffColor = q.difficulty <= Math.ceil(total * 0.33) ? "#34D399" : q.difficulty <= Math.ceil(total * 0.67) ? "#FBBF24" : "#F87171";
  const diffLabel = q.difficulty <= Math.ceil(total * 0.33) ? "Foundation" : q.difficulty <= Math.ceil(total * 0.67) ? "Moderate" : "Challenging";

  return (
    <>
      {modal && <SlideModal qIdx={qIdx} total={total} onDone={(d) => handleModalDone(d, modal)} />}
      
      <div className={`animated-card ${animClass}`}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: chColor + "1A", border: `1.5px solid ${chColor}40`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 16, color: chColor, flexShrink: 0,
            boxShadow: `0 4px 12px ${chColor}20`
          }}>Q{qIdx + 1}</div>
          <Tag color={diffColor}>{diffLabel} · {q.difficulty}/{total}</Tag>
          
          <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
            <button onClick={() => onDataChange({ savedLater: !qData?.savedLater })} style={{
              padding: "6px 12px", borderRadius: 10, cursor: "pointer",
              background: qData?.savedLater ? "rgba(251,191,36,0.15)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${qData?.savedLater ? "#FBBF2460" : "rgba(255,255,255,0.1)"}`,
              color: qData?.savedLater ? "#FBBF24" : "#9CA3AF", fontSize: 14,
              transition: "all 0.2s cubic-bezier(0.4,0,0.2,1)", fontFamily: "inherit",
            }}>
              {qData?.savedLater ? "🔖 Saved" : "🔖 Save"}
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 18, background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 5 }}>
          {[["q","❓ Problem Statement"],["c","💡 Concept Breakdown"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{
              flex: 1, padding: "8px 0", borderRadius: 8, border: "none",
              background: tab === id ? chColor + "20" : "transparent",
              color: tab === id ? chColor : "#9CA3AF",
              fontWeight: tab === id ? 700 : 500, fontSize: 14,
              cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
            }}>{label}</button>
          ))}
        </div>

        <div style={{
          background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 16, padding: "24px", minHeight: 220,
          boxShadow: "inset 0 2px 10px rgba(0,0,0,0.2)"
        }}>
          {tab === "q" ? (
            <div className="fade-in">
              <p style={{ color: "#F3F4F6", fontSize: 16, lineHeight: 1.6, margin: "0 0 20px", fontWeight: 500 }}>
                {q.q}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
                {q.options.map((opt, i) => {
                  const correct = opt === q.answer;
                  return (
                    <div key={i} style={{
                      padding: "12px 16px", borderRadius: 10, fontSize: 15,
                      background: showAns && correct ? "rgba(52,211,153,0.15)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${showAns && correct ? "#34D39960" : "rgba(255,255,255,0.08)"}`,
                      color: showAns && correct ? "#34D399" : "#D1D5DB",
                      fontWeight: showAns && correct ? 700 : 500,
                      transition: "all 0.3s ease",
                    }}>
                      {showAns && correct ? "✓ " : ""}{opt}
                    </div>
                  );
                })}
              </div>
              <button onClick={() => setShowAns(s => !s)} style={{
                padding: "8px 18px", borderRadius: 10,
                background: showAns ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.05)",
                border: `1px solid ${showAns ? "#6366F160" : "rgba(255,255,255,0.1)"}`,
                color: showAns ? "#818CF8" : "#9CA3AF",
                fontSize: 14, fontWeight: 600, cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
              }}>
                {showAns ? "🙈 Hide Solution" : "👁 View Solution"}
              </button>
            </div>
          ) : (
            <div className="fade-in">
              <div style={{ fontSize: 12, color: "#9CA3AF", fontWeight: 800, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 12 }}>
                Underlying Physics Concept
              </div>
              <p style={{ color: "#E5E7EB", fontSize: 15, lineHeight: 1.7, margin: 0 }}>{q.concept}</p>
              {showAns && (
                <div style={{
                  marginTop: 18, padding: "12px 16px", borderRadius: 10,
                  background: "rgba(52,211,153,0.1)", border: "1px solid #34D39940",
                  color: "#34D399", fontSize: 14, fontWeight: 700,
                }}>Final Answer: {q.answer}</div>
              )}
              {!showAns && (
                <button onClick={() => setShowAns(true)} style={{
                  marginTop: 18, padding: "8px 18px", borderRadius: 10,
                  background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                  color: "#9CA3AF", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                }}>👁 View Final Answer</button>
              )}
            </div>
          )}
        </div>

        <div style={{
          display: "flex", alignItems: "center", gap: 16, marginTop: 16,
          padding: "12px 16px", borderRadius: 12,
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
        }}>
          <span style={{ fontSize: 13, color: "#9CA3AF", fontWeight: 500 }}>Your Rating:</span>
          <Stars value={qData?.stars || 0} onChange={(v) => onDataChange({ stars: v })} size={18} />
          {qData?.solved !== undefined && (
            <span style={{
              marginLeft: "auto", fontSize: 13, fontWeight: 700,
              color: qData.solved ? "#34D399" : "#F87171",
              background: qData.solved ? "rgba(52,211,153,0.1)" : "rgba(248,113,113,0.1)",
              padding: "4px 10px", borderRadius: 8
            }}>
              {qData.solved ? "✓ Solved" : "✗ Missed"}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
          <button onClick={() => setModal("prev")} disabled={qIdx === 0} style={{
            flex: 1, padding: "14px", borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.03)",
            color: qIdx === 0 ? "#374151" : "#D1D5DB",
            cursor: qIdx === 0 ? "not-allowed" : "pointer",
            fontSize: 15, fontWeight: 600, fontFamily: "inherit", transition: "all 0.2s",
          }}>← Previous</button>
          
          <button onClick={() => setModal("next")} disabled={qIdx === total - 1} style={{
            flex: 1, padding: "14px", borderRadius: 12, border: "none",
            background: qIdx === total - 1 ? "rgba(255,255,255,0.05)" : `linear-gradient(135deg, ${chColor}, ${chColor}99)`,
            color: qIdx === total - 1 ? "#374151" : "#030712",
            cursor: qIdx === total - 1 ? "not-allowed" : "pointer",
            fontSize: 15, fontWeight: 800, fontFamily: "inherit", transition: "all 0.2s",
            boxShadow: qIdx === total - 1 ? "none" : `0 6px 16px ${chColor}40`,
          }}>Next Question →</button>
        </div>
      </div>
    </>
  );
});

// ─── QUESTION SET LOADER ──────────────────────────────────────────────────────

function QuestionSet({ chapter, level, appState, dispatch }) {
  const key = `${chapter.id}_${level.id}`;
 const [qs, setQs] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : (appState.qs?.[key] || null);
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
    // Only fetch if not in state AND not in localStorage
    if (!appState.qs?.[key] && !localStorage.getItem(key)) {
      fetchQs();
    }
  }, [key]);
  const fetchQs = async () => {
    setLoading(true); setErr(null);
    try {
      const API_KEY = import.meta.env.VITE_API_KEY;
      const MODEL = "gemini-2.0-flash"; 

      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: level.promptFn(chapter) }] }],
          generationConfig: { responseMimeType: "application/json" }
        }),
      });

      if (!res.ok) throw new Error("Quota or Network Error");

      const result = await res.json();
      const data = JSON.parse(result.candidates[0].content.parts[0].text); 

      setQs(data);
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn("API Failed. Dropping back to pre-recorded questions.", e);
      
      const backupKey = `${chapter.id}_${level.id}`;
      const backupData = fallbackQuestions[backupKey];
      
      if (backupData) {
        setQs(backupData);
        setErr(null); 
      } else {
        setErr("API exhausted and no local fallback available for this topic.");
      }
    } finally {
      setLoading(false);
    }
  };
      
      const data = await res.json();
      const rawText = data.candidates[0].content.parts[0].text;
      
      // Aggressive extraction: finds the first [ ... ] array structure
      const match = rawText.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (!match) throw new Error("Received invalid format from AI.");
      
      const parsed = JSON.parse(match[0]);
      setQs(parsed);
      dispatch({ type: "SET_QS", key, qs: parsed });
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="fade-in" style={{ textAlign: "center", padding: "80px 20px" }}>
      <div style={{
        width: 50, height: 50, borderRadius: "50%", margin: "0 auto 24px",
        border: `4px solid ${level.color}22`, borderTop: `4px solid ${level.color}`,
        animation: "spin 0.8s linear infinite",
      }} />
      <div style={{ color: "#E5E7EB", fontSize: 16, fontWeight: 600 }}>
        Synthesizing {level.qCount} {level.label} problems...
      </div>
      <div style={{ color: "#6B7280", fontSize: 13, marginTop: 8 }}>Applying strict JEE logic constraints.</div>
    </div>
  );

  if (err) return (
    <div className="fade-in" style={{ textAlign: "center", padding: "60px 20px", background: "rgba(248,113,113,0.05)", borderRadius: 16, border: "1px solid rgba(248,113,113,0.2)" }}>
      <div style={{ fontSize: 36, marginBottom: 16 }}>⚠️</div>
      <div style={{ color: "#F87171", fontSize: 15, marginBottom: 20, fontWeight: 500 }}>{err}</div>
      <button onClick={fetchQs} style={{
        padding: "10px 24px", borderRadius: 10, border: "none",
        background: `linear-gradient(135deg,${level.color},${level.color}99)`,
        color: "#030712", fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
      }}>Re-attempt Generation</button>
    </div>
  );

  if (!qs) return null;

  return (
    <QuestionCard
      key={`${key}_${idx}`}
      q={qs[idx]} qIdx={idx} total={qs.length}
      chColor={chapter.color} qData={appState.qd?.[key]?.[idx] || {}}
      onDataChange={(updates) => dispatch({ type: "UPD_Q", key, idx, updates })}
      onPrev={() => setIdx(i => Math.max(0, i - 1))}
      onNext={() => setIdx(i => Math.min(qs.length - 1, i + 1))}
    />
  );
}

// ─── ANALYSIS TAB ──────────────────────────────────────────────────────────────

const AnalysisTab = memo(({ appState }) => {
  const [open, setOpen] = useState(null);

  const totals = (() => {
    let ts = 0, tq = 0, tsl = 0;
    CHAPTERS.forEach(ch => LEVELS.forEach(lv => {
      const key = `${ch.id}_${lv.id}`;
      const qs = appState.qs?.[key];
      if (!qs) return;
      tq += qs.length;
      qs.forEach((_, i) => {
        const d = appState.qd?.[key]?.[i];
        if (d?.solved) ts++;
        if (d?.savedLater) tsl++;
      });
    }));
    return { ts, tq, tsl, pct: tq ? Math.round((ts / tq) * 100) : 0 };
  })();

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 26 }}>
        <div style={{ fontSize: 11, color: "#818CF8", fontWeight: 800, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 6 }}>Diagnostics</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: "-0.5px" }}>📊 Performance Analysis</h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 30 }}>
        {[
          { l: "Solved Accuracy", v: `${totals.ts}/${totals.tq}`, c: "#34D399" },
          { l: "Completion Rate", v: `${totals.pct}%`, c: "#60A5FA" },
          { l: "Bookmarked", v: totals.tsl, c: "#FBBF24" },
        ].map(x => (
          <div key={x.l} style={{
            padding: "18px 16px", borderRadius: 16,
            background: x.c + "10", border: `1px solid ${x.c}30`,
            boxShadow: `inset 0 2px 10px ${x.c}05`
          }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: x.c }}>{x.v}</div>
            <div style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4, fontWeight: 600 }}>{x.l}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {CHAPTERS.map(ch => {
          const isOpen = open === ch.id;
          const chData = LEVELS.map(lv => {
            const key = `${ch.id}_${lv.id}`;
            const qs = appState.qs?.[key];
            const solved = qs ? qs.filter((_, i) => appState.qd?.[key]?.[i]?.solved).length : 0;
            return { lv, key, qs, solved };
          });
          const chSolved = chData.reduce((a, b) => a + b.solved, 0);
          const chTotal = chData.reduce((a, b) => a + (b.qs?.length || 0), 0);

          return (
            <div key={ch.id} style={{
              border: `1px solid ${isOpen ? ch.color + "50" : "rgba(255,255,255,0.08)"}`,
              borderRadius: 16, overflow: "hidden",
              boxShadow: isOpen ? `0 4px 20px ${ch.color}15` : "none",
              transition: "all 0.3s cubic-bezier(0.4,0,0.2,1)",
              background: isOpen ? "rgba(255,255,255,0.02)" : "transparent"
            }}>
              <button onClick={() => setOpen(isOpen ? null : ch.id)} style={{
                width: "100%", padding: "16px 20px", border: "none",
                background: isOpen ? ch.color + "15" : "rgba(255,255,255,0.02)",
                cursor: "pointer", textAlign: "left",
                display: "flex", alignItems: "center", gap: 14,
                transition: "background 0.2s", fontFamily: "inherit",
              }}>
                <span style={{ fontSize: 20 }}>{ch.emoji}</span>
                <span style={{ fontWeight: 700, color: "#F3F4F6", fontSize: 15, flex: 1 }}>{ch.name}</span>
                {chTotal > 0 && <Tag color={ch.color}>{chSolved}/{chTotal}</Tag>}
                <span style={{
                  color: "#9CA3AF", transition: "transform 0.3s cubic-bezier(0.4,0,0.2,1)",
                  transform: isOpen ? "rotate(90deg)" : "none", display: "inline-block", fontSize: 18
                }}>›</span>
              </button>

              <div style={{
                maxHeight: isOpen ? "800px" : "0", opacity: isOpen ? 1 : 0,
                overflow: "hidden", transition: "all 0.4s cubic-bezier(0.4,0,0.2,1)",
              }}>
                <div style={{ padding: "8px 20px 20px" }}>
                  {chData.map(({ lv, key, qs, solved }) => (
                    <div key={lv.id} style={{ marginTop: 18 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <span style={{ color: lv.color, fontSize: 14 }}>{lv.icon}</span>
                        <span style={{ fontSize: 12, color: lv.color, fontWeight: 800, letterSpacing: "1px", textTransform: "uppercase" }}>
                          {lv.label}
                        </span>
                        {qs && <Tag color={lv.color}>{solved}/{qs.length}</Tag>}
                      </div>
                      {qs ? (
                        <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fill, minmax(28px, 1fr))`, gap: 6 }}>
                          {qs.map((_, i) => {
                            const d = appState.qd?.[key]?.[i];
                            return (
                              <div key={i} title={`Q${i+1}${d?.solved ? " ✓" : ""}`} style={{
                                aspectRatio: "1", borderRadius: 8,
                                background: d?.solved ? lv.color + "25" : "rgba(255,255,255,0.04)",
                                border: `1px solid ${d?.solved ? lv.color + "60" : "rgba(255,255,255,0.1)"}`,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 11, color: d?.solved ? lv.color : "#6B7280",
                                fontWeight: d?.solved ? 800 : 600,
                                position: "relative", transition: "all 0.2s",
                              }}>
                                {d?.solved ? "✓" : i + 1}
                                {d?.savedLater && <div style={{ position: "absolute", top: -3, right: -3, width: 8, height: 8, background: "#FBBF24", borderRadius: "50%", border: "2px solid #111827" }} />}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, color: "#6B7280", paddingLeft: 4, fontWeight: 500 }}>Awaiting Generation</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

// ─── SAVED TAB ────────────────────────────────────────────────────────────────

const SavedTab = memo(({ appState }) => {
  const items = [];
  CHAPTERS.forEach(ch => LEVELS.forEach(lv => {
    const key = `${ch.id}_${lv.id}`;
    const qs = appState.qs?.[key];
    if (qs) qs.forEach((q, i) => {
      if (appState.qd?.[key]?.[i]?.savedLater)
        items.push({ ch, lv, q, i, d: appState.qd[key][i] });
    });
  }));

  if (!items.length) return (
    <div className="fade-in" style={{ textAlign: "center", padding: "80px 20px" }}>
      <div style={{ fontSize: 50, marginBottom: 16, filter: "grayscale(1) opacity(0.3)" }}>🔖</div>
      <div style={{ color: "#E5E7EB", fontSize: 18, fontWeight: 700 }}>No Bookmarks</div>
      <div style={{ color: "#6B7280", fontSize: 14, marginTop: 8 }}>Tag difficult questions to review them here.</div>
    </div>
  );

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 26 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, letterSpacing: "-0.5px" }}>🔖 Revision Queue</h1>
        <div style={{ color: "#9CA3AF", fontSize: 14, marginTop: 6, fontWeight: 500 }}>{items.length} prioritized problems</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {items.map(({ ch, lv, q, i, d }, idx) => (
          <div key={idx} style={{
            padding: "20px", borderRadius: 16,
            background: "rgba(255,255,255,0.02)", border: `1px solid ${ch.color}30`,
            boxShadow: `0 4px 12px ${ch.color}08`,
          }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 16 }}>{ch.emoji}</span>
              <Tag color={ch.color}>{ch.name}</Tag>
              <Tag color={lv.color}>{lv.short}</Tag>
              <span style={{ fontSize: 12, color: "#9CA3AF", fontWeight: 700 }}>Q{i + 1}</span>
              {d.solved !== undefined && (
                <span style={{ fontSize: 12, color: d.solved ? "#34D399" : "#F87171", fontWeight: 800 }}>
                  {d.solved ? "✓ Solved" : "✗ Missed"}
                </span>
              )}
            </div>
            <p style={{ color: "#E5E7EB", fontSize: 14, margin: 0, lineHeight: 1.7, fontWeight: 500 }}>{q.q}</p>
          </div>
        ))}
      </div>
    </div>
  );
});

// ─── ROOT APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [st, setSt] = useState(load);
  const [ch, setCh] = useState(CHAPTERS[0]);
  const [lv, setLv] = useState(null);
  const [tab, setTab] = useState("practice");
  const [sidebar, setSidebar] = useState(true);
  const [fade, setFade] = useState(true);

  useEffect(() => { save(st); }, [st]);

  const dispatch = useCallback((action) => {
    setSt(prev => {
      const n = { ...prev };
      if (action.type === "SET_QS") n.qs = { ...n.qs, [action.key]: action.qs };
      if (action.type === "UPD_Q") {
        const qd = { ...(n.qd || {}) };
        qd[action.key] = { ...(qd[action.key] || {}) };
        qd[action.key][action.idx] = { ...(qd[action.key][action.idx] || {}), ...action.updates };
        n.qd = qd;
      }
      return n;
    });
  }, []);

  const transition = useCallback((fn) => {
    setFade(false);
    setTimeout(() => { fn(); setFade(true); }, 200);
  }, []);

  const TABS = [
    { id: "practice", label: "📚 Practice" },
    { id: "analysis", label: "📊 Analysis" },
    { id: "saved",    label: "🔖 Review" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "#030712", color: "#F9FAFB",
      fontFamily: "'Inter', system-ui, sans-serif", display: "flex", flexDirection: "column",
    }}>
      {/* GLOBAL STYLES INJECTED HERE FOR EFFICIENCY */}
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #030712; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        
        .fade-in { animation: fadeIn 0.4s ease forwards; }
        
        /* Layout Transitions */
        .animated-card { transition: opacity 0.25s ease, transform 0.25s cubic-bezier(0.34,1.56,0.64,1); }
        .slide-in-right { opacity: 1; transform: translate3d(0,0,0); animation: slideInR 0.3s cubic-bezier(0.34,1.56,0.64,1); }
        .slide-in-left { opacity: 1; transform: translate3d(0,0,0); animation: slideInL 0.3s cubic-bezier(0.34,1.56,0.64,1); }
        .slide-out-left { opacity: 0; transform: translate3d(-40px,0,0); }
        .slide-out-right { opacity: 0; transform: translate3d(40px,0,0); }
        
        @keyframes slideInR { from { opacity: 0; transform: translate3d(40px,0,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
        @keyframes slideInL { from { opacity: 0; transform: translate3d(-40px,0,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
      `}</style>

      <header style={{
        height: 64, background: "rgba(3,7,18,0.8)", borderBottom: "1px solid rgba(255,255,255,0.08)",
        padding: "0 20px", display: "flex", alignItems: "center", gap: 16,
        position: "sticky", top: 0, zIndex: 300, backdropFilter: "blur(16px)",
      }}>
        <button onClick={() => setSidebar(s => !s)} style={{
          background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", 
          color: "#D1D5DB", cursor: "pointer", fontSize: 18, padding: "8px 10px", borderRadius: 10, transition: "all 0.2s"
        }}>☰</button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10, background: "linear-gradient(135deg,#6366F1,#8B5CF6)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, boxShadow: "0 2px 10px rgba(99,102,241,0.4)"
          }}>⚛</div>
          <span style={{ fontWeight: 900, fontSize: 18, letterSpacing: "-0.5px" }}>
            PhysicsPrep <span style={{ color: "#818CF8" }}>JEE</span>
          </span>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {TABS.map(t => (
            <Pill key={t.id} active={tab === t.id} color="#818CF8" onClick={() => transition(() => setTab(t.id))}>{t.label}</Pill>
          ))}
        </div>
      </header>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <aside style={{
          width: sidebar ? 240 : 0, flexShrink: 0, background: "#0B0F19", 
          borderRight: "1px solid rgba(255,255,255,0.06)", overflowY: "auto", 
          transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
        }}>
          <div style={{ width: 240, padding: "20px 0" }}>
            <div style={{ padding: "0 20px 12px", fontSize: 11, fontWeight: 800, color: "#6B7280", letterSpacing: "1.5px", textTransform: "uppercase" }}>
              Syllabus Matrix
            </div>
            {CHAPTERS.map(c => {
              const active = ch.id === c.id;
              const total = LEVELS.reduce((a, l) => a + (st.qs?.[`${c.id}_${l.id}`]?.length || 0), 0);
              const done = LEVELS.reduce((a, l) => a + (st.qs?.[`${c.id}_${l.id}`]?.filter((_,i) => st.qd?.[`${c.id}_${l.id}`]?.[i]?.solved).length || 0), 0);
              return (
                <button key={c.id} onClick={() => transition(() => { setCh(c); setLv(null); setTab("practice"); })} style={{
                  width: "100%", padding: "12px 20px", border: "none", borderLeft: `4px solid ${active ? c.color : "transparent"}`,
                  background: active ? `linear-gradient(90deg,${c.color}20,transparent)` : "transparent",
                  color: active ? "#F9FAFB" : "#9CA3AF", cursor: "pointer", textAlign: "left", fontSize: 13,
                  display: "flex", alignItems: "center", gap: 12, transition: "all 0.2s", fontFamily: "inherit",
                }}>
                  <span style={{ fontSize: 18 }}>{c.emoji}</span>
                  <span style={{ flex: 1, fontWeight: active ? 700 : 500 }}>{c.name}</span>
                  {total > 0 && <span style={{ fontSize: 11, color: c.color, fontWeight: 800, background: c.color+"15", padding: "2px 6px", borderRadius: 6 }}>{done}/{total}</span>}
                </button>
              );
            })}
          </div>
        </aside>

        <main style={{ flex: 1, overflowY: "auto", padding: "32px 24px 80px" }}>
          <div style={{
            maxWidth: 760, margin: "0 auto",
            opacity: fade ? 1 : 0, transform: fade ? "translate3d(0,0,0)" : "translate3d(0,10px,0)",
            transition: "opacity 0.2s ease, transform 0.2s cubic-bezier(0.4,0,0.2,1)",
          }}>
            {tab === "analysis" && <AnalysisTab appState={st} />}
            {tab === "saved" && <SavedTab appState={st} />}

            {tab === "practice" && (
              <>
                <div style={{ marginBottom: 30 }}>
                  <div style={{ fontSize: 12, color: ch.color, fontWeight: 800, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: 8 }}>
                    Chapter {ch.id}
                  </div>
                  <h1 style={{ fontSize: 32, fontWeight: 900, margin: 0, letterSpacing: "-1px", display: "flex", alignItems: "center", gap: 12 }}>
                    <span>{ch.emoji}</span>{ch.name}
                  </h1>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
                  {LEVELS.map((l) => {
                    const active = lv?.id === l.id;
                    const key = `${ch.id}_${l.id}`;
                    const qs = st.qs?.[key];
                    const solved = qs ? qs.filter((_,i) => st.qd?.[key]?.[i]?.solved).length : 0;
                    return (
                      <button key={l.id} onClick={() => transition(() => setLv(l))} style={{
                        padding: "16px 20px", borderRadius: 16, border: `1px solid`,
                        borderColor: active ? l.color + "60" : "rgba(255,255,255,0.08)",
                        background: active ? l.color + "15" : "rgba(255,255,255,0.02)",
                        boxShadow: active ? `0 8px 24px ${l.color}20` : "none",
                        cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 16,
                        transition: "all 0.25s cubic-bezier(0.4,0,0.2,1)", fontFamily: "inherit",
                        transform: active ? "scale(1.01)" : "scale(1)"
                      }}>
                        <div style={{
                          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                          background: active ? l.color + "30" : "rgba(255,255,255,0.05)",
                          border: `2px solid ${active ? l.color + "80" : "rgba(255,255,255,0.1)"}`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 20, color: l.color, transition: "all 0.2s",
                        }}>{l.icon}</div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                            <span style={{
                              fontSize: 11, fontWeight: 800, color: "#9CA3AF", background: "rgba(255,255,255,0.06)",
                              padding: "2px 8px", borderRadius: 8, letterSpacing: "0.5px"
                            }}>PHASE {l.num}</span>
                            <span style={{ fontSize: 16, fontWeight: 800, color: active ? "#F9FAFB" : "#D1D5DB" }}>{l.label}</span>
                          </div>
                          <div style={{ fontSize: 13, color: "#9CA3AF", fontWeight: 500 }}>{l.desc}</div>
                        </div>

                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          {qs ? (
                            <>
                              <div style={{ fontSize: 16, fontWeight: 800, color: l.color }}>{solved}/{qs.length}</div>
                              <div style={{ fontSize: 11, color: "#6B7280", fontWeight: 600, textTransform: "uppercase" }}>Cleared</div>
                            </>
                          ) : (
                            <div style={{ fontSize: 13, color: "#6B7280", fontWeight: 600 }}>Locked</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {lv ? (
                  <QuestionSet key={`${ch.id}_${lv.id}`} chapter={ch} level={lv} appState={st} dispatch={dispatch} />
                ) : (
                  <div className="fade-in" style={{
                    textAlign: "center", padding: "60px 20px", border: "2px dashed rgba(255,255,255,0.08)", borderRadius: 20, background: "rgba(255,255,255,0.01)"
                  }}>
                    <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.8 }}>{ch.emoji}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#E5E7EB" }}>Initialize a Training Phase</div>
                    <div style={{ fontSize: 14, color: "#6B7280", marginTop: 8, fontWeight: 500 }}>45 total problems governed by strict JEE logic constraints.</div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
