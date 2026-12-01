import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Measurement } from "../db";
import { title, useCatalog } from "../lib/catalog";
import { fmtKg, workingSets, workoutVolume } from "../lib/calc";
import { BarChart, LineChart } from "../components/Charts";
import { BodyMap } from "../components/BodyMap";
import { NumInput } from "../components/NumInput";
import { Empty, TopBar, fmtDate } from "../components/ui";
import { startOfWeek } from "./Home";
import { fineLabel, targetsOf, type Fine } from "../lib/anatomy";

type Tab = "overview" | "muscles" | "body";

export default function Progress() {
  const [tab, setTab] = useState<Tab>("overview");
  return (
    <>
      <TopBar title="Progress" />
      <div className="tabs" style={{ marginBottom: 12 }}>
        <button className={tab === "overview" ? "on" : ""} onClick={() => setTab("overview")}>
          Overview
        </button>
        <button className={tab === "muscles" ? "on" : ""} onClick={() => setTab("muscles")}>
          Muscles
        </button>
        <button className={tab === "body" ? "on" : ""} onClick={() => setTab("body")}>
          Measurements
        </button>
      </div>
      {tab === "overview" && <Overview />}
      {tab === "muscles" && <Muscles />}
      {tab === "body" && <Body />}
    </>
  );
}

const WEEK = 7 * 864e5;

function Overview() {
  const workouts = useLiveQuery(() => db.workouts.orderBy("startedAt").toArray(), []);
  const [metric, setMetric] = useState<"volume" | "workouts" | "duration">("volume");
  const [weeks, setWeeks] = useState(12);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  });
  const nav = useNavigate();

  const series = useMemo(() => {
    const end = startOfWeek(Date.now());
    const pts = Array.from({ length: weeks }, (_, i) => {
      const start = end - (weeks - 1 - i) * WEEK;
      return { start, label: new Date(start).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), value: 0 };
    });
    for (const w of workouts ?? []) {
      const idx = Math.floor((startOfWeek(w.startedAt) - pts[0].start) / WEEK + 0.5);
      if (idx < 0 || idx >= pts.length) continue;
      pts[idx].value += metric === "volume" ? workoutVolume(w) : metric === "workouts" ? 1 : (w.finishedAt - w.startedAt) / 60000;
    }
    return pts;
  }, [workouts, metric, weeks]);

  const days = useMemo(() => {
    const m = new Map<string, number>();
    (workouts ?? []).forEach((w) => m.set(new Date(w.startedAt).toDateString(), w.id!));
    return m;
  }, [workouts]);

  if (workouts && workouts.length === 0) return <Empty icon="📊">Finish a workout to see your progress.</Empty>;

  const fmt = metric === "volume" ? (n: number) => `${(n / 1000).toFixed(1)}t` : metric === "duration" ? (n: number) => `${Math.round(n)}m` : (n: number) => String(n);
  const first = new Date(month);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i - lead + 1));
  const today = new Date().toDateString();
  const monthCount = cells.filter((d) => d.getMonth() === first.getMonth() && days.has(d.toDateString())).length;

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row between">
          <div className="tabs" style={{ flex: 1 }}>
            {(["volume", "workouts", "duration"] as const).map((m) => (
              <button key={m} className={metric === m ? "on" : ""} onClick={() => setMetric(m)}>
                {title(m)}
              </button>
            ))}
          </div>
        </div>
        <BarChart data={series} format={fmt} />
        <div className="chips">
          {[
            [4, "1 month"],
            [12, "3 months"],
            [26, "6 months"],
            [52, "1 year"],
          ].map(([n, l]) => (
            <button key={n} className={`chip ${weeks === n ? "on" : ""}`} onClick={() => setWeeks(n as number)}>
              {l}
            </button>
          ))}
        </div>
        <div className="small muted">Per week</div>
      </div>

      <div className="card stack">
        <div className="row between">
          <button className="icon-btn" aria-label="Previous month" onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() - 1, 1).getTime())}>
            ‹
          </button>
          <div className="center">
            <div className="bold">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div>
            <div className="tiny muted">
              {monthCount} workout day{monthCount === 1 ? "" : "s"}
            </div>
          </div>
          <button className="icon-btn" aria-label="Next month" onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() + 1, 1).getTime())}>
            ›
          </button>
        </div>
        <div className="cal">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="dow">
              {d}
            </div>
          ))}
          {cells.map((d, i) => {
            const key = d.toDateString();
            const wid = days.get(key);
            return (
              <button
                key={i}
                className={`day ${d.getMonth() !== first.getMonth() ? "out" : ""} ${wid ? "on" : ""} ${key === today ? "today" : ""}`}
                style={{ border: 0, background: wid ? undefined : "transparent" }}
                onClick={() => wid && nav(`/workout/${wid}`)}
                disabled={!wid}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Muscles() {
  const workouts = useLiveQuery(() => db.workouts.toArray(), []);
  const { byId } = useCatalog();
  const [days, setDays] = useState(7);
  const sets = useMemo(() => {
    const since = Date.now() - days * 864e5;
    const m: Record<string, number> = {};
    for (const w of workouts ?? []) {
      if (w.startedAt < since) continue;
      for (const e of w.exercises) {
        const ex = byId.get(e.exerciseId);
        const n = workingSets(e).length;
        if (ex) targetsOf(ex).primary.forEach((x) => (m[x] = (m[x] ?? 0) + n));
      }
    }
    return m;
  }, [workouts, byId, days]);
  const max = Math.max(1, ...Object.values(sets));
  const rows = Object.entries(sets).sort((a, b) => b[1] - a[1]);
  return (
    <div className="stack">
      <div className="chips">
        {[7, 14, 30, 90].map((d) => (
          <button key={d} className={`chip ${days === d ? "on" : ""}`} onClick={() => setDays(d)}>
            Last {d} days
          </button>
        ))}
      </div>
      <div className="card stack">
        <BodyMap values={Object.fromEntries(rows.map(([m, v]) => [m, v / max]))} />
        {rows.length === 0 && <p className="muted center small">No sets in this period.</p>}
        {rows.map(([m, v]) => (
          <div key={m} className="stack" style={{ gap: 3 }}>
            <div className="row between small">
              <span>{fineLabel(m as Fine)}</span>
              <span className="muted">{v} sets</span>
            </div>
            <div className="progress-line">
              <div style={{ width: `${(100 * v) / max}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="tiny muted center">Counts working sets where the muscle is a primary target.</p>
    </div>
  );
}

const FIELDS: { key: keyof Measurement; label: string; unit: string }[] = [
  { key: "bodyWeight", label: "Body weight", unit: "kg" },
  { key: "bodyFat", label: "Body fat", unit: "%" },
  { key: "waist", label: "Waist", unit: "cm" },
  { key: "chest", label: "Chest", unit: "cm" },
  { key: "arm", label: "Arm", unit: "cm" },
  { key: "thigh", label: "Thigh", unit: "cm" },
];

function Body() {
  const list = useLiveQuery(() => db.measurements.orderBy("date").toArray(), []);
  const [draft, setDraft] = useState<Partial<Measurement>>({});
  const [chart, setChart] = useState<keyof Measurement>("bodyWeight");
  const hasValue = FIELDS.some((f) => draft[f.key] != null);

  async function save() {
    if (!hasValue) return;
    await db.measurements.add({ ...draft, date: Date.now() });
    setDraft({});
  }

  const points = (list ?? [])
    .filter((m) => m[chart] != null)
    .map((m) => ({ label: new Date(m.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), value: Number(m[chart]) }));
  const unit = FIELDS.find((f) => f.key === chart)?.unit ?? "";

  return (
    <div className="stack">
      <div className="card stack">
        <div className="bold">New entry</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {FIELDS.map((f) => (
            <label key={f.key} className="small muted">
              {f.label} ({f.unit})
              <NumInput label={f.label} value={draft[f.key] as number | undefined} onChange={(n) => setDraft({ ...draft, [f.key]: n })} />
            </label>
          ))}
        </div>
        <button className="btn primary block" disabled={!hasValue} onClick={save}>
          Save measurements
        </button>
      </div>

      <div className="card stack">
        <div className="chips">
          {FIELDS.map((f) => (
            <button key={f.key} className={`chip ${chart === f.key ? "on" : ""}`} onClick={() => setChart(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        {points.length ? <LineChart data={points} format={(n) => `${Math.round(n * 10) / 10}${unit}`} /> : <p className="muted center small">No entries yet.</p>}
      </div>

      {[...(list ?? [])].reverse().map((m) => (
        <div key={m.id} className="list-item">
          <div className="grow">
            <div className="small bold">{fmtDate(m.date)}</div>
            <div className="small muted">
              {FIELDS.filter((f) => m[f.key] != null)
                .map((f) => (f.key === "bodyWeight" ? fmtKg(m.bodyWeight!) : `${f.label} ${m[f.key]}${f.unit}`))
                .join(" · ")}
            </div>
          </div>
          <button className="icon-btn" aria-label="Delete entry" onClick={() => confirm("Delete this entry?") && db.measurements.delete(m.id!)}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
