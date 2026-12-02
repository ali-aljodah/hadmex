import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Routine } from "../db";
import { useCatalog } from "../lib/catalog";
import { fmtRest } from "../lib/calc";
import { getActive, startWorkout } from "../lib/active";
import { Empty, Sheet, Thumb, TopBar } from "../components/ui";
import { fineLabel, targetsOf } from "../lib/anatomy";
import { NumInput, toEnglishDigits } from "../components/NumInput";

export function Programs() {
  const programs = useLiveQuery(() => db.programs.toArray(), []);
  const routines = useLiveQuery(() => db.routines.toArray(), []);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const nav = useNavigate();

  async function create() {
    if (!name.trim()) return;
    const id = await db.programs.add({ name: name.trim(), createdAt: Date.now() });
    setName("");
    setOpen(false);
    nav(`/program/${id}`);
  }

  const sorted = [...(programs ?? [])].sort((a, b) => (b.lastUsedAt ?? b.createdAt) - (a.lastUsedAt ?? a.createdAt));

  return (
    <>
      <TopBar
        title="Programs"
        right={
          <button className="icon-btn" aria-label="New program" onClick={() => setOpen(true)}>
            +
          </button>
        }
      />
      {programs && programs.length === 0 && (
        <Empty icon="🗂️">
          <p>A program holds your training days, like “5 DAY SPLIT”.</p>
          <button className="btn primary" onClick={() => setOpen(true)}>
            Create a program
          </button>
        </Empty>
      )}
      <div className="stack">
        {sorted.map((p) => {
          const n = (routines ?? []).filter((r) => r.programId === p.id).length;
          return (
            <Link key={p.id} to={`/program/${p.id}`} className="list-item">
              <div className="thumb empty">{p.name.trim().charAt(0).toUpperCase()}</div>
              <div className="grow">
                <div className="bold bidi ellipsis" dir="auto">
                  {p.name}
                </div>
                <div className="small muted">
                  {n} routine{n === 1 ? "" : "s"}
                </div>
              </div>
              <span className="muted">›</span>
            </Link>
          );
        })}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="New program">
        <div className="stack">
          <input className="input bidi" dir="auto" autoFocus placeholder="e.g. 5 DAY SPLIT" value={name} onChange={(e) => setName(toEnglishDigits(e.target.value))} />
          <button className="btn primary block" disabled={!name.trim()} onClick={create}>
            Create
          </button>
        </div>
      </Sheet>
    </>
  );
}

export function ProgramDetail() {
  const id = Number(useParams().id);
  const program = useLiveQuery(() => db.programs.get(id), [id]);
  const routines = useLiveQuery(() => db.routines.where("programId").equals(id).sortBy("order"), [id]);
  const { byId } = useCatalog();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState("");

  if (program === undefined) return null;
  if (!program) return <Empty icon="🤷">Program not found.</Empty>;

  async function addRoutine() {
    const order = routines?.length ?? 0;
    const rid = await db.routines.add({ programId: id, name: `Day ${order + 1}`, order, exercises: [] });
    nav(`/routine/${rid}`);
  }

  async function start(r: Routine) {
    if (await getActive()) {
      nav("/log");
      return;
    }
    await startWorkout({ routine: r });
    nav("/log");
  }

  async function remove() {
    if (!confirm(`Delete “${program!.name}” and its routines?`)) return;
    await db.transaction("rw", db.programs, db.routines, async () => {
      await db.routines.where("programId").equals(id).delete();
      await db.programs.delete(id);
    });
    nav("/programs", { replace: true });
  }

  return (
    <>
      <TopBar
        title={program.name}
        back
        right={
          <button className="icon-btn" aria-label="Edit program" onClick={() => { setName(program.name); setEdit(true); }}>
            ✎
          </button>
        }
      />
      <div className="stack">
        {(routines ?? []).map((r) => (
          <div key={r.id} className="card stack">
            <div className="row">
              <Link to={`/routine/${r.id}`} className="grow">
                <div className="bold bidi ellipsis" dir="auto">
                  {r.name}
                </div>
                <div className="small muted">
                  {r.exercises.length} exercises · {r.exercises.reduce((a, e) => a + e.sets, 0)} sets
                </div>
              </Link>
              <button className="btn primary sm" onClick={() => start(r)} disabled={!r.exercises.length}>
                Start
              </button>
            </div>
            {r.exercises.length > 0 && (
              <div className="row" style={{ gap: 6, overflow: "hidden" }}>
                {r.exercises.slice(0, 6).map((e, i) => (
                  <Thumb key={i} ex={byId.get(e.exerciseId)} size={40} />
                ))}
                {r.exercises.length > 6 && <span className="small muted">+{r.exercises.length - 6}</span>}
              </div>
            )}
          </div>
        ))}
        <button className="btn block" onClick={addRoutine}>
          + Add routine (training day)
        </button>
      </div>
      <Sheet open={edit} onClose={() => setEdit(false)} title="Edit program">
        <div className="stack">
          <input className="input bidi" dir="auto" value={name} onChange={(e) => setName(toEnglishDigits(e.target.value))} />
          <button
            className="btn primary block"
            disabled={!name.trim()}
            onClick={async () => {
              await db.programs.update(id, { name: name.trim() });
              setEdit(false);
            }}
          >
            Save
          </button>
          <button className="btn danger block" onClick={remove}>
            Delete program
          </button>
        </div>
      </Sheet>
    </>
  );
}

const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];

export function RoutineEditor() {
  const id = Number(useParams().id);
  const routine = useLiveQuery(() => db.routines.get(id), [id]);
  const { byId } = useCatalog();
  const nav = useNavigate();

  if (routine === undefined) return null;
  if (!routine) return <Empty icon="🤷">Routine not found.</Empty>;
  const r = routine;

  const save = (patch: Partial<Routine>) => db.routines.update(id, patch);
  const setEx = (i: number, patch: Partial<Routine["exercises"][number]>) =>
    save({ exercises: r.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const move = (i: number, d: number) => {
    const list = [...r.exercises];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    save({ exercises: list });
  };

  async function remove() {
    if (!confirm(`Delete routine “${r.name}”?`)) return;
    await db.routines.delete(id);
    nav(-1);
  }

  return (
    <>
      <TopBar title="Edit routine" back />
      <div className="stack">
        <DraftText value={r.name} onCommit={(name) => save({ name })} label="Routine name" />
        {r.exercises.map((e, i) => {
          const ex = byId.get(e.exerciseId);
          return (
            <div key={i} className="card stack">
              <div className="row">
                <Thumb ex={ex} size={44} />
                <div className="grow">
                  <div className="bold bidi ellipsis" dir="auto">
                    {ex?.name ?? e.exerciseId}
                  </div>
                  {ex && <div className="target ellipsis">{targetsOf(ex).primary.map(fineLabel).join(" · ")}</div>}
                </div>
                <button className="icon-btn" aria-label="Move up" onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button className="icon-btn" aria-label="Move down" onClick={() => move(i, 1)}>
                  ↓
                </button>
                <button className="icon-btn" aria-label="Remove" onClick={() => save({ exercises: r.exercises.filter((_, j) => j !== i) })}>
                  ✕
                </button>
              </div>
              <div className="row">
                <label className="grow small muted">
                  Sets
                  <NumInput label="Sets" decimal={false} value={e.sets} onChange={(n) => setEx(i, { sets: Math.max(1, Math.round(n ?? 1)) })} />
                </label>
                <label className="grow small muted">
                  Reps
                  <NumInput label="Reps" decimal={false} value={e.reps} onChange={(n) => setEx(i, { reps: n == null ? undefined : Math.round(n) })} />
                </label>
                <label className="grow small muted">
                  Rest
                  <select className="input" value={e.restSeconds} onChange={(v) => setEx(i, { restSeconds: Number(v.target.value) })}>
                    {REST_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {fmtRest(s)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          );
        })}
        <Link className="btn block" to={`/exercises?pick=routine:${id}`}>
          + Add exercises
        </Link>
        <button className="btn danger block ghost" onClick={remove}>
          Delete routine
        </button>
      </div>
    </>
  );
}

/** Text field that keeps typing local (no cursor jumps) and saves as you type. */
function DraftText({ value, onCommit, label }: { value: string; onCommit: (v: string) => void; label: string }) {
  const [text, setText] = useState(value);
  return (
    <input
      className="input bidi"
      dir="auto"
      aria-label={label}
      value={text}
      onChange={(e) => {
        const v = toEnglishDigits(e.target.value);
        setText(v);
        onCommit(v);
      }}
    />
  );
}

export { REST_OPTIONS };
