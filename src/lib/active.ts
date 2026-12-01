import { db, type ActiveWorkout, type LoggedExercise, type LoggedSet, type Routine, type Workout } from "../db";
import { workingSets } from "./calc";

export const DEFAULT_REST = 90;

export async function getActive(): Promise<ActiveWorkout | undefined> {
  return db.active.get("active");
}

export async function updateActive(fn: (a: ActiveWorkout) => void): Promise<void> {
  await db.transaction("rw", db.active, async () => {
    const a = await db.active.get("active");
    if (!a) return;
    fn(a);
    await db.active.put(a);
  });
}

/** The sets the user did for this exercise last time (to pre-fill and show as "previous"). */
export async function lastSetsFor(exerciseId: string): Promise<LoggedSet[] | null> {
  const recent = await db.workouts.orderBy("startedAt").reverse().toArray();
  for (const w of recent) {
    const e = w.exercises.find((x) => x.exerciseId === exerciseId);
    if (e && workingSets(e).length) return e.sets.filter((s) => s.done);
  }
  return null;
}

export async function newLoggedExercise(exerciseId: string, setCount = 3, reps?: number, rest = DEFAULT_REST): Promise<LoggedExercise> {
  const prev = await lastSetsFor(exerciseId);
  const sets: LoggedSet[] = Array.from({ length: setCount }, (_, i) => {
    const p = prev?.[i] ?? prev?.[prev.length - 1];
    return {
      kind: "N",
      weight: p?.weight,
      reps: p?.reps ?? reps,
      seconds: p?.seconds,
      meters: p?.meters,
      done: false,
    };
  });
  return { exerciseId, restSeconds: rest, sets };
}

export async function startWorkout(opts: { title?: string; routine?: Routine } = {}): Promise<void> {
  const existing = await getActive();
  if (existing) return;
  const exercises: LoggedExercise[] = [];
  if (opts.routine) {
    for (const r of opts.routine.exercises) {
      exercises.push(await newLoggedExercise(r.exerciseId, r.sets, r.reps, r.restSeconds));
    }
    if (opts.routine.programId) await db.programs.update(opts.routine.programId, { lastUsedAt: Date.now() });
  }
  await db.active.put({
    key: "active",
    title: opts.title ?? opts.routine?.name ?? defaultTitle(),
    startedAt: Date.now(),
    routineId: opts.routine?.id,
    exercises,
  });
}

/** Start a new workout with the same exercises as a past one. */
export async function repeatWorkout(w: Workout): Promise<void> {
  if (await getActive()) return;
  const exercises: LoggedExercise[] = w.exercises.map((e) => ({
    exerciseId: e.exerciseId,
    restSeconds: e.restSeconds,
    sets: e.sets.map((s) => ({ ...s, done: false })),
  }));
  await db.active.put({ key: "active", title: w.title, startedAt: Date.now(), exercises });
}

export async function finishActive(): Promise<number | undefined> {
  const a = await getActive();
  if (!a) return;
  const exercises = a.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
    .filter((e) => e.sets.length > 0);
  let id: number | undefined;
  await db.transaction("rw", db.workouts, db.active, async () => {
    if (exercises.length) {
      id = await db.workouts.add({
        title: a.title.trim() || defaultTitle(),
        startedAt: a.startedAt,
        finishedAt: Date.now(),
        routineId: a.routineId,
        exercises,
      });
    }
    await db.active.delete("active");
  });
  return id;
}

export async function discardActive(): Promise<void> {
  await db.active.delete("active");
}

function defaultTitle(): string {
  const h = new Date().getHours();
  const part = h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
  return `${part} Workout`;
}
