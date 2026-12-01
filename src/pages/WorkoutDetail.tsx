import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useCatalog } from "../lib/catalog";
import {
  MEDAL_ICON,
  RECORD_LABEL,
  REP_BUCKETS,
  earlierBests,
  fmtDuration,
  fmtKg,
  fmtRest,
  repBucket,
  setRecords,
  setVolume,
  workingSets,
  workoutSetCount,
  workoutVolume,
} from "../lib/calc";
import { getActive, repeatWorkout } from "../lib/active";
import { BodyMap, MiniMap } from "../components/BodyMap";
import { fineLabel, targetsOf, type Fine } from "../lib/anatomy";
import { Empty, Thumb, TopBar, fmtDate } from "../components/ui";

export default function WorkoutDetail() {
  const id = Number(useParams().id);
  const w = useLiveQuery(() => db.workouts.get(id).then((x) => x ?? null), [id]);
  const all = useLiveQuery(() => db.workouts.toArray(), []);
  const { byId } = useCatalog();
  const nav = useNavigate();

  const records = useMemo(() => {
    if (!w || !all) return [];
    return w.exercises.map((e) => setRecords(e, earlierBests(all, e.exerciseId, w.startedAt)));
  }, [w, all]);

  const breakdown = useMemo(() => {
    const buckets = [0, 0, 0, 0];
    const muscles: Record<string, number> = {};
    if (w) {
      for (const e of w.exercises) {
        const ex = byId.get(e.exerciseId);
        for (const s of workingSets(e)) {
          if (s.reps) buckets[repBucket(s.reps)]++;
          if (!ex) continue;
          const t = targetsOf(ex);
          t.primary.forEach((m) => (muscles[m] = (muscles[m] ?? 0) + 1));
          t.secondary.forEach((m) => (muscles[m] = (muscles[m] ?? 0) + 0.5));
        }
      }
    }
    return { buckets, muscles };
  }, [w, byId]);

  if (w === undefined) return null;
  if (w === null) return <Empty icon="🤷">Workout not found.</Empty>;
  const workout = w;

  const maxMuscle = Math.max(1, ...Object.values(breakdown.muscles));
  const heat = Object.fromEntries(Object.entries(breakdown.muscles).map(([m, v]) => [m, v / maxMuscle]));
  const muscleRows = Object.entries(breakdown.muscles).sort((a, b) => b[1] - a[1]);
  const totalMuscle = muscleRows.reduce((a, [, v]) => a + v, 0);
  const recordCount = records.reduce((a, m) => a + [...m.values()].reduce((x, l) => x + l.length, 0), 0);

  async function again() {
    if (!(await getActive())) await repeatWorkout(workout);
    nav("/log");
  }
  async function remove() {
    if (!confirm("Delete this workout permanently?")) return;
    await db.workouts.delete(id);
    nav("/", { replace: true });
  }

  return (
    <>
      <TopBar title={workout.title} back />
      <p className="small muted" style={{ marginTop: -6 }}>
        {fmtDate(workout.startedAt, true)}
      </p>
      <div className="stats">
        <div className="stat">
          <div className="v">{fmtDuration(workout.finishedAt - workout.startedAt)}</div>
          <div className="k">Duration</div>
        </div>
        <div className="stat">
          <div className="v">{fmtKg(workoutVolume(workout))}</div>
          <div className="k">Volume</div>
        </div>
        <div className="stat">
          <div className="v">🏅 {recordCount}</div>
          <div className="k">Records</div>
        </div>
      </div>

      <div className="section-title">Exercises</div>
      <div className="stack">
        {workout.exercises.map((e, i) => {
          const ex = byId.get(e.exerciseId);
          let n = 0;
          return (
            <div key={i} className="card stack" style={{ gap: 6 }}>
              <Link to={`/exercise/${encodeURIComponent(e.exerciseId)}`} className="row">
                <Thumb ex={ex} size={44} />
                <div className="grow">
                  <div className="bold bidi ellipsis" dir="auto">
                    {ex?.name ?? e.exerciseId}
                  </div>
                  {ex && <div className="target ellipsis">{targetsOf(ex).primary.map(fineLabel).join(" · ")}</div>}
                  <div className="tiny muted">Rest {fmtRest(e.restSeconds)}</div>
                </div>
                {ex && <MiniMap targets={targetsOf(ex)} height={64} />}
              </Link>
              {e.note && (
                <div className="small bidi muted" dir="auto">
                  {e.note}
                </div>
              )}
              {e.sets.map((s, k) => {
                if (s.kind === "N") n++;
                const recs = records[i]?.get(k) ?? [];
                return (
                  <div key={k} className="row small" style={{ alignItems: "flex-start" }}>
                    <span className={`set-kind ${s.kind}`} style={{ width: 30, height: 26, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>
                      {s.kind === "N" ? n : s.kind}
                    </span>
                    <div className="grow stack" style={{ gap: 4 }}>
                      <span style={{ whiteSpace: "nowrap", lineHeight: "26px" }}>
                        {s.weight != null && s.reps != null && `${s.weight}kg × ${s.reps} reps`}
                        {s.weight == null && s.reps != null && `${s.reps} reps`}
                        {s.meters != null && `${s.meters}m `}
                        {s.seconds != null && `${s.seconds}s`}
                        {s.reps != null && s.weight ? <span className="muted"> · {fmtKg(setVolume(s))}</span> : null}
                      </span>
                      {recs.length > 0 && (
                        <span className="row" style={{ gap: 4, flexWrap: "wrap" }}>
                          {recs.map((r) => (
                            <span key={r.kind} className="medal">
                              {MEDAL_ICON[r.medal]} {RECORD_LABEL[r.kind]}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="section-title">Breakdown</div>
      <div className="card stack">
        <div className="stats">
          <div className="stat">
            <div className="v">{workout.exercises.length}</div>
            <div className="k">Exercises</div>
          </div>
          <div className="stat">
            <div className="v">{workoutSetCount(workout)}</div>
            <div className="k">Sets</div>
          </div>
          <div className="stat">
            <div className="v">{Math.round(workoutVolume(workout)).toLocaleString("en-US")}</div>
            <div className="k">Volume kg</div>
          </div>
        </div>
        <BodyMap values={heat} />
        {muscleRows.map(([m, v]) => (
          <div key={m} className="stack" style={{ gap: 3 }}>
            <div className="row between small">
              <span>{fineLabel(m as Fine)}</span>
              <span className="muted">{Math.round((100 * v) / totalMuscle)}%</span>
            </div>
            <div className="progress-line">
              <div style={{ width: `${(100 * v) / maxMuscle}%` }} />
            </div>
          </div>
        ))}
        <div className="section-title" style={{ marginTop: 6 }}>
          Sets by rep range
        </div>
        {REP_BUCKETS.map((label, i) => (
          <div key={label} className="row between small">
            <span>{label}</span>
            <span className="muted">
              {breakdown.buckets[i]} set{breakdown.buckets[i] === 1 ? "" : "s"}
            </span>
          </div>
        ))}
      </div>

      <div className="stack" style={{ marginTop: 16 }}>
        <button className="btn primary block" onClick={again}>
          ↻ Do this workout again
        </button>
        <button className="btn danger ghost block" onClick={remove}>
          Delete workout
        </button>
      </div>
    </>
  );
}
