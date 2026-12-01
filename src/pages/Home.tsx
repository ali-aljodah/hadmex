import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Workout } from "../db";
import { useCatalog } from "../lib/catalog";
import { earlierBests, fmtDuration, fmtKg, setRecords, workoutVolume } from "../lib/calc";
import { getActive, startWorkout } from "../lib/active";
import { Empty, Thumb, fmtDate } from "../components/ui";

export default function Home() {
  const workouts = useLiveQuery(() => db.workouts.orderBy("startedAt").reverse().toArray(), []);
  const active = useLiveQuery(() => db.active.get("active").then((a) => a ?? null), []);
  const nav = useNavigate();
  const { byId } = useCatalog();

  const recordCounts = useMemo(() => {
    const m = new Map<number, number>();
    const all = workouts ?? [];
    for (const w of all) {
      let n = 0;
      for (const e of w.exercises) {
        const recs = setRecords(e, earlierBests(all, e.exerciseId, w.startedAt));
        recs.forEach((list) => (n += list.length));
      }
      m.set(w.id!, n);
    }
    return m;
  }, [workouts]);

  const thisWeek = useMemo(() => {
    const start = startOfWeek(Date.now());
    return (workouts ?? []).filter((w) => w.startedAt >= start).length;
  }, [workouts]);

  async function startEmpty() {
    if (!(await getActive())) await startWorkout();
    nav("/log");
  }

  return (
    <>
      <div className="topbar">
        <h1 className="brand">
          HAD<b>MEX</b>
        </h1>
        <Link to="/settings" className="icon-btn" aria-label="Settings">
          ⚙
        </Link>
      </div>

      <div className="stats" style={{ marginBottom: 12 }}>
        <div className="stat">
          <div className="v">{workouts?.length ?? 0}</div>
          <div className="k">Workouts</div>
        </div>
        <div className="stat">
          <div className="v">{thisWeek}</div>
          <div className="k">This week</div>
        </div>
        <div className="stat">
          <div className="v">{fmtKg((workouts ?? []).reduce((a, w) => a + workoutVolume(w), 0) / 1000).replace(" kg", "t")}</div>
          <div className="k">Lifted</div>
        </div>
      </div>

      {active ? (
        <Link to="/log" className="btn primary block">
          ▶ Resume “{active.title}”
        </Link>
      ) : (
        <div className="row">
          <button className="btn primary grow" onClick={startEmpty}>
            + Start workout
          </button>
          <Link to="/programs" className="btn">
            From program
          </Link>
        </div>
      )}

      <div className="section-title">History</div>
      {workouts && workouts.length === 0 && <Empty icon="🏁">Your finished workouts will show up here.</Empty>}
      <div className="stack">
        {(workouts ?? []).map((w) => (
          <WorkoutCard key={w.id} w={w} records={recordCounts.get(w.id!) ?? 0} names={w.exercises.map((e) => byId.get(e.exerciseId))} />
        ))}
      </div>
    </>
  );
}

function WorkoutCard({ w, records, names }: { w: Workout; records: number; names: ReturnType<ReturnType<typeof useCatalog>["byId"]["get"]>[] }) {
  return (
    <Link to={`/workout/${w.id}`} className="card stack" style={{ gap: 8 }}>
      <div>
        <div className="bold bidi ellipsis" dir="auto" style={{ fontSize: 17 }}>
          {w.title}
        </div>
        <div className="small muted">{fmtDate(w.startedAt, true)}</div>
      </div>
      <div className="row small" style={{ gap: 16 }}>
        <span>
          <span className="muted">Time </span>
          {fmtDuration(w.finishedAt - w.startedAt)}
        </span>
        <span>
          <span className="muted">Volume </span>
          {fmtKg(workoutVolume(w))}
        </span>
        {records > 0 && <span>🏅 {records}</span>}
      </div>
      <div className="row" style={{ gap: 6, overflow: "hidden" }}>
        {names.slice(0, 7).map((ex, i) => (
          <Thumb key={i} ex={ex} size={38} />
        ))}
        {names.length > 7 && <span className="small muted">+{names.length - 7}</span>}
      </div>
    </Link>
  );
}

export function startOfWeek(ms: number): number {
  const d = new Date(ms);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}
