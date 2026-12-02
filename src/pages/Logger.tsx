import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type ActiveWorkout, type CatalogExercise, type LoggedExercise, type LoggedSet, type SetKind } from "../db";
import { useCatalog } from "../lib/catalog";
import { discardActive, finishActive } from "../lib/active";
import { fmtClock, fmtKg, fmtRest, workingSets, workoutVolume } from "../lib/calc";
import { NumInput, toEnglishDigits } from "../components/NumInput";
import { Empty, Sheet, Thumb } from "../components/ui";
import { REST_OPTIONS } from "./Programs";
import { MiniMap } from "../components/BodyMap";
import { Alternatives } from "../components/Alternatives";
import { fineLabel, targetsOf } from "../lib/anatomy";

const KIND_NEXT: Record<SetKind, SetKind> = { N: "W", W: "F", F: "D", D: "N" };
const KIND_NAME: Record<SetKind, string> = { N: "Normal", W: "Warm-up", F: "Failure", D: "Drop set" };

export default function Logger() {
  const stored = useLiveQuery(() => db.active.get("active").then((a) => a ?? null), []);
  const [w, setW] = useState<ActiveWorkout | null>(null);
  const { byId } = useCatalog();
  const history = useLiveQuery(() => db.workouts.orderBy("startedAt").reverse().toArray(), []);
  const nav = useNavigate();
  const [now, setNow] = useState(Date.now());
  const [menu, setMenu] = useState<number | null>(null);
  const [swap, setSwap] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);

  // Load once from the database; after that this screen owns the draft and writes it back.
  useEffect(() => {
    if (stored !== undefined && w === null) setW(stored);
  }, [stored, w]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const prevByExercise = useMemo(() => {
    const m = new Map<string, LoggedSet[]>();
    for (const h of history ?? []) for (const e of h.exercises) if (!m.has(e.exerciseId) && workingSets(e).length) m.set(e.exerciseId, e.sets);
    return m;
  }, [history]);

  // Rest timer: beep and vibrate once when it reaches zero.
  const firedFor = useRef<number | null>(null);
  const restLeft = w?.restEndsAt ? Math.ceil((w.restEndsAt - now) / 1000) : 0;
  useEffect(() => {
    if (!w?.restEndsAt || restLeft > 0 || firedFor.current === w.restEndsAt) return;
    firedFor.current = w.restEndsAt;
    alertRestDone();
    commit({ ...w, restEndsAt: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restLeft, w?.restEndsAt]);

  if (stored === undefined) return null;
  if (!w) {
    return (
      <Empty icon="🏋️">
        <p>No workout in progress.</p>
        <Link className="btn primary" to="/">
          Go to Home to start one
        </Link>
      </Empty>
    );
  }
  const draft = w;

  function commit(next: ActiveWorkout) {
    setW(next);
    db.active.put(next);
  }
  const setEx = (i: number, fn: (e: LoggedExercise) => LoggedExercise) =>
    commit({ ...draft, exercises: draft.exercises.map((e, j) => (j === i ? fn(e) : e)) });
  const setSet = (i: number, k: number, patch: Partial<LoggedSet>) =>
    setEx(i, (e) => ({ ...e, sets: e.sets.map((s, j) => (j === k ? { ...s, ...patch } : s)) }));

  function toggleDone(i: number, k: number) {
    const e = draft.exercises[i];
    const s = e.sets[k];
    const done = !s.done;
    const exercises = draft.exercises.map((x, j) =>
      j === i ? { ...x, sets: x.sets.map((y, m) => (m === k ? { ...y, done } : y)) } : x
    );
    const restEndsAt = done && e.restSeconds > 0 ? Date.now() + e.restSeconds * 1000 : draft.restEndsAt;
    commit({ ...draft, exercises, restEndsAt });
    if (done) unlockAudio();
  }

  function addSet(i: number) {
    setEx(i, (e) => {
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, { kind: "N", weight: last?.weight, reps: last?.reps, seconds: last?.seconds, meters: last?.meters, done: false }] };
    });
  }

  function move(i: number, d: number) {
    const list = [...draft.exercises];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    commit({ ...draft, exercises: list });
  }

  async function finish() {
    const id = await finishActive();
    setFinishing(false);
    nav(id ? `/workout/${id}` : "/", { replace: true });
  }

  async function discard() {
    if (!confirm("Discard this workout? Nothing will be saved.")) return;
    await discardActive();
    nav("/", { replace: true });
  }

  const doneSets = draft.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const totalSets = draft.exercises.reduce((a, e) => a + e.sets.length, 0);
  const restTotal = draft.restEndsAt ? findRestTotal(draft) : 0;

  return (
    <>
      <div className="topbar">
        <input
          className="input bidi bold"
          dir="auto"
          style={{ fontSize: 18 }}
          value={draft.title}
          onChange={(e) => commit({ ...draft, title: toEnglishDigits(e.target.value) })}
          aria-label="Workout name"
        />
        <button className="btn primary" onClick={() => setFinishing(true)}>
          Finish
        </button>
      </div>
      <div className="stats" style={{ marginBottom: 12 }}>
        <div className="stat">
          <div className="v" style={{ fontVariantNumeric: "tabular-nums" }}>{fmtClock((now - draft.startedAt) / 1000)}</div>
          <div className="k">Duration</div>
        </div>
        <div className="stat">
          <div className="v">{fmtKg(workoutVolume({ exercises: draft.exercises }))}</div>
          <div className="k">Volume</div>
        </div>
        <div className="stat">
          <div className="v">
            {doneSets}/{totalSets}
          </div>
          <div className="k">Sets</div>
        </div>
      </div>

      <div className="stack">
        {draft.exercises.map((e, i) => (
          <ExerciseBlock
            key={i}
            e={e}
            ex={byId.get(e.exerciseId)}
            prev={prevByExercise.get(e.exerciseId)}
            onMenu={() => setMenu(i)}
            onSet={(k, patch) => setSet(i, k, patch)}
            onToggle={(k) => toggleDone(i, k)}
            onAddSet={() => addSet(i)}
            onRemoveSet={(k) => setEx(i, (x) => ({ ...x, sets: x.sets.filter((_, j) => j !== k) }))}
            onNote={(note) => setEx(i, (x) => ({ ...x, note }))}
          />
        ))}
        {draft.exercises.length === 0 && <p className="muted center">Add your first exercise to begin.</p>}
        <Link className="btn block" to="/exercises?pick=log">
          + Add exercises
        </Link>
        <button className="btn danger ghost block" onClick={discard}>
          Discard workout
        </button>
      </div>

      {draft.restEndsAt && restLeft > 0 && (
        <div className="rest-bar">
          <div className="inner">
            <div className="clock">{fmtClock(restLeft)}</div>
            <div className="grow">
              <div className="small muted">Rest</div>
              <div className="progress-line">
                <div style={{ width: `${restTotal ? (100 * restLeft) / restTotal : 0}%` }} />
              </div>
            </div>
            <button className="btn sm" onClick={() => commit({ ...draft, restEndsAt: draft.restEndsAt! - 15000 })}>
              −15
            </button>
            <button className="btn sm" onClick={() => commit({ ...draft, restEndsAt: draft.restEndsAt! + 15000 })}>
              +15
            </button>
            <button className="btn sm primary" onClick={() => commit({ ...draft, restEndsAt: undefined })}>
              Skip
            </button>
          </div>
        </div>
      )}

      <Sheet open={menu !== null} onClose={() => setMenu(null)} title={menu !== null ? byId.get(draft.exercises[menu]?.exerciseId)?.name : ""}>
        {menu !== null && draft.exercises[menu] && (
          <div className="stack">
            <label className="small muted">
              Rest timer
              <select
                className="input"
                value={draft.exercises[menu].restSeconds}
                onChange={(v) => setEx(menu, (x) => ({ ...x, restSeconds: Number(v.target.value) }))}
              >
                {REST_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {fmtRest(s)}
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              <button className="btn grow" onClick={() => move(menu, -1)}>
                ↑ Move up
              </button>
              <button className="btn grow" onClick={() => move(menu, 1)}>
                ↓ Move down
              </button>
            </div>
            <button
              className="btn primary"
              onClick={() => {
                setSwap(menu);
                setMenu(null);
              }}
            >
              ⇄ Swap for same-muscle exercise
            </button>
            <Link className="btn" to={`/exercise/${encodeURIComponent(draft.exercises[menu].exerciseId)}`}>
              Exercise details & history
            </Link>
            <button
              className="btn danger"
              onClick={() => {
                commit({ ...draft, exercises: draft.exercises.filter((_, j) => j !== menu) });
                setMenu(null);
              }}
            >
              Remove exercise
            </button>
          </div>
        )}
      </Sheet>

      <Sheet open={swap !== null} onClose={() => setSwap(null)} title="Swap exercise">
        {swap !== null && byId.get(draft.exercises[swap]?.exerciseId) && (
          <Alternatives
            ex={byId.get(draft.exercises[swap].exerciseId)!}
            onPick={(alt) => {
              const old = draft.exercises[swap];
              // Keep the set plan (count, reps, types); clear weights since the equipment changed.
              const sets = old.sets.map((s) => (s.done ? s : { ...s, weight: undefined }));
              const next = { ...old, exerciseId: alt.id, sets: old.sets.some((s) => s.done) ? old.sets : sets };
              const exercises = old.sets.some((s) => s.done)
                ? // Sets already done stay with the old exercise; the swap continues with the remaining ones.
                  [
                    ...draft.exercises.slice(0, swap),
                    { ...old, sets: old.sets.filter((s) => s.done) },
                    { ...old, exerciseId: alt.id, sets: old.sets.filter((s) => !s.done).map((s) => ({ ...s, weight: undefined })) },
                    ...draft.exercises.slice(swap + 1),
                  ].filter((e) => e.sets.length > 0)
                : draft.exercises.map((e, j) => (j === swap ? next : e));
              commit({ ...draft, exercises });
              setSwap(null);
            }}
          />
        )}
      </Sheet>

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finish workout?">
        <div className="stack">
          {doneSets < totalSets && (
            <p className="muted small" style={{ margin: 0 }}>
              {totalSets - doneSets} set{totalSets - doneSets === 1 ? " isn't" : "s aren't"} ticked ✓. Only ticked sets are saved.
            </p>
          )}
          {doneSets === 0 && <p className="small" style={{ margin: 0, color: "var(--warn)" }}>No sets are ticked, so nothing will be saved.</p>}
          <button className="btn primary block" onClick={finish}>
            {doneSets ? "Save workout" : "Close without saving"}
          </button>
          <button className="btn block" onClick={() => setFinishing(false)}>
            Keep training
          </button>
        </div>
      </Sheet>
    </>
  );
}

function ExerciseBlock({
  e,
  ex,
  prev,
  onMenu,
  onSet,
  onToggle,
  onAddSet,
  onRemoveSet,
  onNote,
}: {
  e: LoggedExercise;
  ex?: CatalogExercise;
  prev?: LoggedSet[];
  onMenu: () => void;
  onSet: (k: number, patch: Partial<LoggedSet>) => void;
  onToggle: (k: number) => void;
  onAddSet: () => void;
  onRemoveSet: (k: number) => void;
  onNote: (note: string) => void;
}) {
  const type = ex?.type ?? "weight_reps";
  const [showNote, setShowNote] = useState(!!e.note);
  const cols =
    type === "duration"
      ? ["", "Seconds"]
      : type === "distance_duration"
      ? ["Meters", "Seconds"]
      : type === "bodyweight"
      ? ["+kg", "Reps"]
      : ["kg", "Reps"];
  let normalNo = 0;
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div className="row">
        <Thumb ex={ex} size={44} />
        <div className="grow">
          <div className="bold bidi ellipsis" dir="auto">
            {ex?.name ?? e.exerciseId}
          </div>
          {ex && <div className="target ellipsis">{targetsOf(ex).primary.map(fineLabel).join(" · ")}</div>}
          <div className="tiny muted">Rest {fmtRest(e.restSeconds)}</div>
        </div>
        {ex && <MiniMap targets={targetsOf(ex)} height={64} />}
        <button className="icon-btn" aria-label="Note" onClick={() => setShowNote(!showNote)}>
          ✎
        </button>
        <button className="icon-btn" aria-label="Exercise options" onClick={onMenu}>
          ⋯
        </button>
      </div>
      {showNote && (
        <textarea className="input bidi" dir="auto" placeholder="Note" value={e.note ?? ""} onChange={(v) => onNote(toEnglishDigits(v.target.value))} />
      )}
      <div className="set-grid head">
        <span className="center">Set</span>
        <span className="center">Previous</span>
        <span className="center">{cols[0]}</span>
        <span className="center">{cols[1]}</span>
        <span className="center">✓</span>
      </div>
      {e.sets.map((s, k) => {
        if (s.kind === "N") normalNo++;
        const p = prev?.[k];
        const prevText = !p
          ? "—"
          : type === "duration"
          ? `${p.seconds ?? 0}s`
          : type === "distance_duration"
          ? `${p.meters ?? 0}m · ${p.seconds ?? 0}s`
          : `${p.weight ?? 0}×${p.reps ?? 0}`;
        return (
          <div key={k} className={`set-grid ${s.done ? "set-row-done" : ""}`}>
            <button
              className={`set-kind ${s.kind}`}
              aria-label={`Set type: ${KIND_NAME[s.kind]}. Tap to change. Long-press to delete.`}
              onClick={() => onSet(k, { kind: KIND_NEXT[s.kind] })}
              onContextMenu={(ev) => {
                ev.preventDefault();
                if (confirm("Delete this set?")) onRemoveSet(k);
              }}
            >
              {s.kind === "N" ? normalNo : s.kind}
            </button>
            <span className="prev">{prevText}</span>
            {type === "duration" ? (
              <span />
            ) : type === "distance_duration" ? (
              <NumInput label="Meters" value={s.meters} onChange={(n) => onSet(k, { meters: n })} decimal={false} />
            ) : (
              <NumInput label="Weight in kg" value={s.weight} onChange={(n) => onSet(k, { weight: n })} placeholder={type === "bodyweight" ? "0" : ""} />
            )}
            {type === "duration" || type === "distance_duration" ? (
              <NumInput label="Seconds" value={s.seconds} onChange={(n) => onSet(k, { seconds: n })} decimal={false} />
            ) : (
              <NumInput label="Reps" value={s.reps} onChange={(n) => onSet(k, { reps: n })} decimal={false} />
            )}
            <button className={`check ${s.done ? "on" : ""}`} aria-label={s.done ? "Mark not done" : "Mark done"} onClick={() => onToggle(k)}>
              ✓
            </button>
          </div>
        );
      })}
      <div className="row">
        <button className="btn sm grow" onClick={onAddSet}>
          + Add set
        </button>
        {e.sets.length > 0 && (
          <button className="btn sm ghost" onClick={() => onRemoveSet(e.sets.length - 1)} aria-label="Remove last set">
            − Last set
          </button>
        )}
      </div>
      <div className="tiny muted">Tap the set number to switch: Normal → W warm-up → F failure → D drop set.</div>
    </div>
  );
}

function findRestTotal(w: ActiveWorkout): number {
  // Use the longest rest among exercises with a completed set as the bar's full length.
  const rests = w.exercises.filter((e) => e.sets.some((s) => s.done)).map((e) => e.restSeconds);
  return rests.length ? Math.max(...rests) : 0;
}

let audioCtx: AudioContext | null = null;
function unlockAudio() {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {
    /* audio not available */
  }
}

function alertRestDone() {
  navigator.vibrate?.([200, 100, 200]);
  try {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    [0, 0.25].forEach((d) => {
      const o = audioCtx!.createOscillator();
      const g = audioCtx!.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, t + d);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2);
      o.connect(g).connect(audioCtx!.destination);
      o.start(t + d);
      o.stop(t + d + 0.2);
    });
  } catch {
    /* ignore */
  }
}
