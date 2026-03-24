import { useState, useEffect, useCallback, useMemo } from "react";

/* ─── Constants ─── */
const CATS = {
  facturacion: { label: "Facturación", icon: "💰", color: "#34D399", dark: "#059669", bg: "rgba(52,211,153,0.1)" },
  musculacion: { label: "Musculación", icon: "💪", color: "#F472B6", dark: "#DB2777", bg: "rgba(244,114,182,0.1)" },
  hogar: { label: "Hogar", icon: "🏠", color: "#60A5FA", dark: "#2563EB", bg: "rgba(96,165,250,0.1)" },
};
const CAT_KEYS = Object.keys(CATS);
const FREQ = { daily: "Diaria", weekly: "Semanal", monthly: "Mensual", yearly: "Anual" };
const PERIOD_LABELS = ["Hoy", "Semana", "Mes", "Año"];
const PERIOD_KEYS = ["daily", "weekly", "monthly", "yearly"];

/* ─── Seed Data ─── */
const SEED_TASKS = {
  facturacion: {
    daily: ["Revisar facturas pendientes", "Registrar gastos", "Enviar presupuestos"],
    weekly: ["Conciliación bancaria", "Seguimiento cobros"],
    monthly: ["Cierre mensual", "Declaración impuestos"],
    yearly: ["Auditoría anual"],
  },
  musculacion: {
    daily: ["Entrenamiento", "Registrar comidas", "3L de agua", "8h de sueño"],
    weekly: ["Medir peso/medidas", "Planificar rutina"],
    monthly: ["Fotos progreso", "Ajustar nutrición"],
    yearly: ["Revisión médica"],
  },
  hogar: {
    daily: ["Hacer la cama", "Lavar platos", "Recoger salón"],
    weekly: ["Aspirar casa", "Lavar ropa", "Compra semanal"],
    monthly: ["Limpieza profunda cocina", "Revisar despensa"],
    yearly: ["Limpieza armarios"],
  },
};

function buildInitialTasks() {
  const tasks = [];
  for (const cat of CAT_KEYS) {
    for (const freq of PERIOD_KEYS) {
      for (const name of SEED_TASKS[cat][freq]) {
        tasks.push({ id: crypto.randomUUID?.() || Math.random().toString(36).slice(2), cat, freq, name, done: false });
      }
    }
  }
  return tasks;
}

const SEED_GOALS = [
  { id: "g1", cat: "facturacion", title: "Facturar 5.000€/mes", target: 5000, current: 2100, unit: "€" },
  { id: "g2", cat: "facturacion", title: "50 clientes activos", target: 50, current: 32, unit: "" },
  { id: "g3", cat: "musculacion", title: "Press banca 100kg", target: 100, current: 72, unit: "kg" },
  { id: "g4", cat: "musculacion", title: "Peso corporal 78kg", target: 78, current: 84, unit: "kg" },
  { id: "g5", cat: "hogar", title: "Completar mudanza", target: 100, current: 45, unit: "%" },
];

/* ─── Progress Ring ─── */
function Ring({ pct, size = 120, stroke = 10, color = "#34D399", bgColor = "rgba(255,255,255,0.08)", children, animate = true }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={bgColor} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={animate ? offset : circ}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
}

/* ─── Multi Ring (3 categories) ─── */
function MultiRing({ values, size = 180 }) {
  const strokes = [12, 10, 8];
  const gaps = [0, 16, 32];
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        {CAT_KEYS.map((key, i) => {
          const r = (size - strokes[i]) / 2 - gaps[i];
          const circ = 2 * Math.PI * r;
          const pct = values[key] || 0;
          const offset = circ - (Math.min(pct, 100) / 100) * circ;
          return (
            <g key={key}>
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokes[i]} />
              <circle
                cx={size / 2} cy={size / 2} r={r} fill="none"
                stroke={CATS[key].color} strokeWidth={strokes[i]} strokeLinecap="round"
                strokeDasharray={circ} strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)" }}
              />
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {CAT_KEYS.map(k => (
          <span key={k} style={{ fontSize: 11, color: CATS[k].color, fontWeight: 600, lineHeight: 1.5 }}>
            {CATS[k].icon} {Math.round(values[k] || 0)}%
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── Bar Chart ─── */
function BarChart({ data, color, height = 100 }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height, padding: "0 4px" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <div style={{
            width: "100%", maxWidth: 28, borderRadius: 6,
            background: d.value > 0 ? color : "rgba(255,255,255,0.06)",
            height: `${Math.max((d.value / max) * (height - 24), 4)}px`,
            transition: "height 0.8s cubic-bezier(0.4,0,0.2,1)",
            opacity: d.value > 0 ? 1 : 0.3,
          }} />
          <span style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", fontWeight: 500 }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── Goal Card ─── */
function GoalCard({ goal, onUpdate }) {
  const pct = goal.target === 0 ? 100 : Math.round((goal.current / goal.target) * 100);
  const cat = CATS[goal.cat];
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(goal.current);

  return (
    <div style={{
      background: "rgba(255,255,255,0.04)", borderRadius: 16, padding: 16,
      border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 16,
    }}>
      <Ring pct={pct} size={56} stroke={5} color={cat.color}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>{pct}%</span>
      </Ring>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", marginBottom: 4 }}>{goal.title}</div>
        {editing ? (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="number" value={val}
              onChange={e => setVal(Number(e.target.value))}
              style={{
                width: 70, background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 8, padding: "4px 8px", color: "#fff", fontSize: 13, outline: "none",
              }}
            />
            <button onClick={() => { onUpdate(goal.id, val); setEditing(false); }}
              style={{ background: cat.color, color: "#000", border: "none", borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
              ✓
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
              {goal.current}{goal.unit} / {goal.target}{goal.unit}
            </span>
            <button onClick={() => { setVal(goal.current); setEditing(true); }}
              style={{ background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 6, padding: "2px 8px", fontSize: 11, color: "rgba(255,255,255,0.5)", cursor: "pointer" }}>
              Editar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Add Task Modal ─── */
function AddModal({ cat, onAdd, onClose }) {
  const [name, setName] = useState("");
  const [freq, setFreq] = useState("daily");
  const c = CATS[cat];
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(10px)", zIndex: 999, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 420, background: "#1a1a2e", borderRadius: "24px 24px 0 0",
        padding: "24px 20px 40px", animation: "slideUp 0.3s ease",
      }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.15)", margin: "0 auto 20px" }} />
        <h3 style={{ color: "#fff", fontSize: 18, fontWeight: 700, margin: "0 0 20px", textAlign: "center" }}>
          Nueva tarea — {c.label}
        </h3>
        <input
          value={name} onChange={e => setName(e.target.value)} placeholder="Nombre de la tarea..."
          style={{
            width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 15, outline: "none", marginBottom: 16,
          }}
        />
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          {PERIOD_KEYS.map(f => (
            <button key={f} onClick={() => setFreq(f)} style={{
              flex: 1, padding: "10px 0", borderRadius: 10, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer",
              background: freq === f ? c.color : "rgba(255,255,255,0.06)",
              color: freq === f ? "#000" : "rgba(255,255,255,0.5)",
              transition: "all 0.2s",
            }}>{FREQ[f]}</button>
          ))}
        </div>
        <button onClick={() => { if (name.trim()) { onAdd(name.trim(), freq); onClose(); } }}
          style={{
            width: "100%", padding: 16, borderRadius: 14, border: "none", fontSize: 16, fontWeight: 700,
            background: c.color, color: "#000", cursor: "pointer", opacity: name.trim() ? 1 : 0.4,
          }}>
          Añadir tarea
        </button>
      </div>
    </div>
  );
}

/* ─── Add Goal Modal ─── */
function AddGoalModal({ cat, onAdd, onClose }) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const c = CATS[cat];
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(10px)", zIndex: 999, display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 420, background: "#1a1a2e", borderRadius: "24px 24px 0 0",
        padding: "24px 20px 40px", animation: "slideUp 0.3s ease",
      }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.15)", margin: "0 auto 20px" }} />
        <h3 style={{ color: "#fff", fontSize: 18, fontWeight: 700, margin: "0 0 20px", textAlign: "center" }}>
          Nuevo objetivo — {c.label}
        </h3>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Facturar 10.000€/mes"
          style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 15, outline: "none", marginBottom: 12 }} />
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          <input value={target} onChange={e => setTarget(e.target.value)} placeholder="Objetivo" type="number"
            style={{ flex: 1, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 15, outline: "none" }} />
          <input value={unit} onChange={e => setUnit(e.target.value)} placeholder="Unidad (€, kg...)"
            style={{ width: 110, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "14px 16px", color: "#fff", fontSize: 15, outline: "none" }} />
        </div>
        <button onClick={() => { if (title.trim() && target) { onAdd({ id: Date.now().toString(), cat, title: title.trim(), target: Number(target), current: 0, unit }); onClose(); } }}
          style={{ width: "100%", padding: 16, borderRadius: 14, border: "none", fontSize: 16, fontWeight: 700, background: c.color, color: "#000", cursor: "pointer", opacity: title.trim() && target ? 1 : 0.4 }}>
          Crear objetivo
        </button>
      </div>
    </div>
  );
}

/* ─── Main App ─── */
export default function HabitTracker() {
  const [tasks, setTasks] = useState(buildInitialTasks);
  const [goals, setGoals] = useState(SEED_GOALS);
  const [view, setView] = useState("dashboard"); // dashboard | category | goals
  const [activeCat, setActiveCat] = useState(null);
  const [periodIdx, setPeriodIdx] = useState(0);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setTimeout(() => setMounted(true), 100); }, []);

  const toggle = useCallback((id) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }, []);

  const addTask = useCallback((name, freq) => {
    setTasks(prev => [...prev, { id: Date.now().toString(), cat: activeCat, freq, name, done: false }]);
  }, [activeCat]);

  const deleteTask = useCallback((id) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  const updateGoal = useCallback((id, val) => {
    setGoals(prev => prev.map(g => g.id === id ? { ...g, current: val } : g));
  }, []);

  const addGoal = useCallback((goal) => {
    setGoals(prev => [...prev, goal]);
  }, []);

  const deleteGoal = useCallback((id) => {
    setGoals(prev => prev.filter(g => g.id !== id));
  }, []);

  /* ─── Stats Computation ─── */
  const stats = useMemo(() => {
    const res = {};
    for (const cat of CAT_KEYS) {
      const byFreq = {};
      for (const freq of PERIOD_KEYS) {
        const catTasks = tasks.filter(t => t.cat === cat && t.freq === freq);
        const done = catTasks.filter(t => t.done).length;
        byFreq[freq] = { total: catTasks.length, done, pct: catTasks.length ? Math.round((done / catTasks.length) * 100) : 0 };
      }
      const allCat = tasks.filter(t => t.cat === cat);
      const allDone = allCat.filter(t => t.done).length;
      res[cat] = { ...byFreq, all: { total: allCat.length, done: allDone, pct: allCat.length ? Math.round((allDone / allCat.length) * 100) : 0 } };
    }
    const allT = tasks.length;
    const allD = tasks.filter(t => t.done).length;
    res.global = { total: allT, done: allD, pct: allT ? Math.round((allD / allT) * 100) : 0 };
    return res;
  }, [tasks]);

  const weekData = useMemo(() => {
    const days = ["L", "M", "X", "J", "V", "S", "D"];
    return days.map((d, i) => ({ label: d, value: Math.round(Math.random() * 60 + stats.global.pct * 0.4) }));
  }, [stats.global.pct]);

  /* ─── SCREENS ─── */
  const renderDashboard = () => (
    <div style={{ animation: mounted ? "fadeIn 0.6s ease" : "none" }}>
      {/* Header */}
      <div style={{ padding: "16px 20px 0", marginBottom: 8 }}>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", fontWeight: 500, letterSpacing: 1, textTransform: "uppercase" }}>Tu Progreso</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: "#fff", letterSpacing: -0.5 }}>Dashboard</div>
      </div>

      {/* Global progress */}
      <div style={{
        margin: "12px 16px", padding: 24, borderRadius: 24,
        background: "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
        border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 24,
      }}>
        <MultiRing values={Object.fromEntries(CAT_KEYS.map(k => [k, stats[k]?.all.pct || 0]))} size={160} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 42, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{stats.global.pct}%</div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginTop: 4, fontWeight: 500 }}>progreso global</div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginTop: 8 }}>
            {stats.global.done} de {stats.global.total} tareas
          </div>
        </div>
      </div>

      {/* Period tabs */}
      <div style={{ display: "flex", gap: 6, margin: "0 16px 16px", background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 4 }}>
        {PERIOD_LABELS.map((p, i) => (
          <button key={p} onClick={() => setPeriodIdx(i)} style={{
            flex: 1, padding: "8px 0", borderRadius: 10, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer",
            background: periodIdx === i ? "rgba(255,255,255,0.1)" : "transparent",
            color: periodIdx === i ? "#fff" : "rgba(255,255,255,0.35)",
            transition: "all 0.2s",
          }}>{p}</button>
        ))}
      </div>

      {/* Category cards */}
      {CAT_KEYS.map((key, i) => {
        const c = CATS[key];
        const s = stats[key]?.[PERIOD_KEYS[periodIdx]] || { pct: 0, done: 0, total: 0 };
        return (
          <div key={key}
            onClick={() => { setActiveCat(key); setView("category"); }}
            style={{
              margin: "0 16px 12px", padding: 20, borderRadius: 20, cursor: "pointer",
              background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)",
              display: "flex", alignItems: "center", gap: 18,
              animation: `fadeSlideUp 0.5s ease ${i * 0.1}s both`,
              transition: "transform 0.2s, background 0.2s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
          >
            <Ring pct={s.pct} size={64} stroke={6} color={c.color}>
              <span style={{ fontSize: 20 }}>{c.icon}</span>
            </Ring>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{c.label}</div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
                {s.done}/{s.total} completadas
              </div>
              {/* Mini progress bar */}
              <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)", marginTop: 10, overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 2, background: c.color, width: `${s.pct}%`, transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)" }} />
              </div>
            </div>
            <span style={{ fontSize: 22, fontWeight: 800, color: c.color }}>{s.pct}%</span>
          </div>
        );
      })}

      {/* Weekly chart */}
      <div style={{ margin: "8px 16px 16px", padding: 20, borderRadius: 20, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)" }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 16 }}>Actividad semanal</div>
        <BarChart data={weekData} color="rgba(139,92,246,0.7)" height={80} />
      </div>

      {/* Goals preview */}
      <div style={{ margin: "0 16px 120px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>Objetivos</div>
          <button onClick={() => setView("goals")} style={{
            background: "none", border: "none", color: "rgba(139,92,246,0.8)", fontSize: 12, fontWeight: 600, cursor: "pointer",
          }}>Ver todos →</button>
        </div>
        {goals.slice(0, 3).map(g => (
          <div key={g.id} style={{ marginBottom: 8 }}><GoalCard goal={g} onUpdate={updateGoal} /></div>
        ))}
      </div>
    </div>
  );

  const renderCategory = () => {
    if (!activeCat) return null;
    const c = CATS[activeCat];
    const s = stats[activeCat];
    const periodKey = PERIOD_KEYS[periodIdx];
    const catTasks = tasks.filter(t => t.cat === activeCat && t.freq === periodKey);
    const catGoals = goals.filter(g => g.cat === activeCat);

    return (
      <div style={{ animation: "fadeIn 0.4s ease" }}>
        {/* Back button */}
        <div style={{ padding: "16px 20px 0" }}>
          <button onClick={() => setView("dashboard")} style={{
            background: "none", border: "none", color: "rgba(255,255,255,0.5)", fontSize: 14, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6, padding: 0,
          }}>
            ← Dashboard
          </button>
        </div>

        {/* Category header */}
        <div style={{ textAlign: "center", padding: "20px 20px 0" }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>{c.icon}</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#fff" }}>{c.label}</div>
        </div>

        {/* Big ring */}
        <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
          <Ring pct={s?.all.pct || 0} size={160} stroke={12} color={c.color}>
            <span style={{ fontSize: 36, fontWeight: 800, color: "#fff" }}>{s?.all.pct || 0}%</span>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>total</span>
          </Ring>
        </div>

        {/* Freq breakdown */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, margin: "0 16px 20px" }}>
          {PERIOD_KEYS.map(f => {
            const d = s?.[f] || { pct: 0, done: 0, total: 0 };
            return (
              <div key={f} style={{
                padding: 14, borderRadius: 16, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)",
                textAlign: "center",
              }}>
                <Ring pct={d.pct} size={48} stroke={4} color={c.color}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>{d.pct}%</span>
                </Ring>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 8, fontWeight: 600 }}>{FREQ[f]}</div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{d.done}/{d.total}</div>
              </div>
            );
          })}
        </div>

        {/* Period tabs */}
        <div style={{ display: "flex", gap: 6, margin: "0 16px 12px", background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 4 }}>
          {PERIOD_LABELS.map((p, i) => (
            <button key={p} onClick={() => setPeriodIdx(i)} style={{
              flex: 1, padding: "8px 0", borderRadius: 10, border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer",
              background: periodIdx === i ? c.color : "transparent",
              color: periodIdx === i ? "#000" : "rgba(255,255,255,0.35)",
              transition: "all 0.2s",
            }}>{p}</button>
          ))}
        </div>

        {/* Task list */}
        <div style={{ margin: "0 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>Tareas — {PERIOD_LABELS[periodIdx]}</div>
            <button onClick={() => setShowAddTask(true)} style={{
              background: c.color, border: "none", color: "#000", width: 28, height: 28, borderRadius: 8,
              fontSize: 18, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}>+</button>
          </div>

          {catTasks.length === 0 && (
            <div style={{ textAlign: "center", padding: 32, color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
              No hay tareas. ¡Añade una!
            </div>
          )}

          {catTasks.map((t, i) => (
            <div key={t.id} style={{
              display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", marginBottom: 8,
              borderRadius: 14, background: t.done ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.05)",
              animation: `fadeSlideUp 0.3s ease ${i * 0.05}s both`,
              transition: "all 0.3s",
            }}>
              <button onClick={() => toggle(t.id)} style={{
                width: 26, height: 26, borderRadius: 8, border: `2px solid ${t.done ? c.color : "rgba(255,255,255,0.15)"}`,
                background: t.done ? c.color : "transparent", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                transition: "all 0.3s",
              }}>
                {t.done && <span style={{ color: "#000", fontSize: 14, fontWeight: 700 }}>✓</span>}
              </button>
              <span style={{
                flex: 1, fontSize: 14, fontWeight: 500,
                color: t.done ? "rgba(255,255,255,0.3)" : "#fff",
                textDecoration: t.done ? "line-through" : "none",
                transition: "all 0.3s",
              }}>{t.name}</span>
              <button onClick={() => deleteTask(t.id)} style={{
                background: "none", border: "none", color: "rgba(255,255,255,0.15)", fontSize: 16, cursor: "pointer", padding: "0 4px",
              }}>×</button>
            </div>
          ))}
        </div>

        {/* Goals for this cat */}
        <div style={{ margin: "24px 16px 120px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>Objetivos</div>
            <button onClick={() => setShowAddGoal(true)} style={{
              background: c.color, border: "none", color: "#000", width: 28, height: 28, borderRadius: 8,
              fontSize: 18, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}>+</button>
          </div>
          {catGoals.map(g => (
            <div key={g.id} style={{ marginBottom: 8, position: "relative" }}>
              <GoalCard goal={g} onUpdate={updateGoal} />
              <button onClick={() => deleteGoal(g.id)} style={{
                position: "absolute", top: 8, right: 8, background: "none", border: "none",
                color: "rgba(255,255,255,0.2)", fontSize: 14, cursor: "pointer",
              }}>×</button>
            </div>
          ))}
        </div>

        {showAddTask && <AddModal cat={activeCat} onAdd={addTask} onClose={() => setShowAddTask(false)} />}
        {showAddGoal && <AddGoalModal cat={activeCat} onAdd={addGoal} onClose={() => setShowAddGoal(false)} />}
      </div>
    );
  };

  const renderGoals = () => (
    <div style={{ animation: "fadeIn 0.4s ease" }}>
      <div style={{ padding: "16px 20px 0" }}>
        <button onClick={() => setView("dashboard")} style={{
          background: "none", border: "none", color: "rgba(255,255,255,0.5)", fontSize: 14, cursor: "pointer", padding: 0,
        }}>← Dashboard</button>
      </div>
      <div style={{ padding: "12px 20px 0" }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: "#fff" }}>Objetivos</div>
      </div>

      {CAT_KEYS.map(cat => {
        const catGoals = goals.filter(g => g.cat === cat);
        const c = CATS[cat];
        return (
          <div key={cat} style={{ margin: "20px 16px 0" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: c.color }}>{c.icon} {c.label}</div>
              <button onClick={() => { setActiveCat(cat); setShowAddGoal(true); }} style={{
                background: c.color, border: "none", color: "#000", width: 26, height: 26, borderRadius: 7,
                fontSize: 16, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              }}>+</button>
            </div>
            {catGoals.length === 0 && <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, padding: "8px 0" }}>Sin objetivos</div>}
            {catGoals.map(g => (
              <div key={g.id} style={{ marginBottom: 8, position: "relative" }}>
                <GoalCard goal={g} onUpdate={updateGoal} />
                <button onClick={() => deleteGoal(g.id)} style={{
                  position: "absolute", top: 8, right: 8, background: "none", border: "none",
                  color: "rgba(255,255,255,0.2)", fontSize: 14, cursor: "pointer",
                }}>×</button>
              </div>
            ))}
          </div>
        );
      })}
      <div style={{ height: 120 }} />
      {showAddGoal && <AddGoalModal cat={activeCat} onAdd={addGoal} onClose={() => { setShowAddGoal(false); }} />}
    </div>
  );

  return (
    <div style={{
      maxWidth: 420, margin: "0 auto", minHeight: "100vh", fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      background: "linear-gradient(180deg, #0f0f1a 0%, #141428 50%, #0d0d1a 100%)",
      position: "relative", overflow: "hidden",
    }}>
      {/* Ambient glow */}
      <div style={{
        position: "fixed", top: -100, left: "50%", transform: "translateX(-50%)",
        width: 400, height: 400, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        * { -webkit-tap-highlight-color: transparent; }
        ::-webkit-scrollbar { display: none; }
        input::placeholder { color: rgba(255,255,255,0.25); }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
      `}</style>

      {/* Content */}
      <div style={{ paddingTop: 12, paddingBottom: 80, position: "relative", zIndex: 1 }}>
        {view === "dashboard" && renderDashboard()}
        {view === "category" && renderCategory()}
        {view === "goals" && renderGoals()}
      </div>

      {/* Bottom Nav */}
      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 420, padding: "12px 0 28px",
        background: "linear-gradient(180deg, transparent, rgba(15,15,26,0.95) 30%)",
        display: "flex", justifyContent: "center", gap: 4, zIndex: 100,
      }}>
        {[
          { id: "dashboard", icon: "◉", label: "Inicio" },
          { id: "cat:facturacion", icon: "💰", label: "Facturas" },
          { id: "cat:musculacion", icon: "💪", label: "Gym" },
          { id: "cat:hogar", icon: "🏠", label: "Hogar" },
          { id: "goals", icon: "🎯", label: "Objetivos" },
        ].map(item => {
          const isActive = item.id === view || (item.id.startsWith("cat:") && view === "category" && activeCat === item.id.split(":")[1]);
          return (
            <button key={item.id} onClick={() => {
              if (item.id === "dashboard") { setView("dashboard"); }
              else if (item.id === "goals") { setView("goals"); }
              else { setActiveCat(item.id.split(":")[1]); setView("category"); }
            }}
              style={{
                background: "none", border: "none", cursor: "pointer", padding: "6px 14px",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                opacity: isActive ? 1 : 0.4, transition: "opacity 0.2s",
              }}>
              <span style={{ fontSize: 20 }}>{item.icon}</span>
              <span style={{ fontSize: 9, color: "#fff", fontWeight: 600 }}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
