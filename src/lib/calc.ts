import type { LoggedExercise, LoggedSet, Workout } from "../db";

/** Estimated one-rep max (Epley), the same formula Lyfta's numbers matched. */
export function epley(weight: number, reps: number): number {
  if (!weight || !reps) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Sets that count toward stats: completed and not warm-ups. */
export function workingSets(ex: LoggedExercise): LoggedSet[] {
  return ex.sets.filter((s) => s.done && s.kind !== "W");
}

export function setVolume(s: LoggedSet): number {
  return (s.weight ?? 0) * (s.reps ?? 0);
}

export function exerciseVolume(ex: LoggedExercise): number {
  return workingSets(ex).reduce((a, s) => a + setVolume(s), 0);
}

export function workoutVolume(w: Pick<Workout, "exercises">): number {
  return w.exercises.reduce((a, e) => a + exerciseVolume(e), 0);
}

export function workoutSetCount(w: Pick<Workout, "exercises">): number {
  return w.exercises.reduce((a, e) => a + workingSets(e).length, 0);
}

export type RecordKind = "weight" | "reps" | "volume" | "orm";
export const RECORD_LABEL: Record<RecordKind, string> = {
  weight: "Weight",
  reps: "Reps",
  volume: "Volume",
  orm: "1RM",
};

export interface ExerciseBests {
  weight: number;
  reps: number;
  volume: number;
  orm: number;
}

export function bestsOf(ex: LoggedExercise): ExerciseBests {
  const b: ExerciseBests = { weight: 0, reps: 0, volume: 0, orm: 0 };
  for (const s of workingSets(ex)) {
    b.weight = Math.max(b.weight, s.weight ?? 0);
    b.reps = Math.max(b.reps, s.reps ?? 0);
    b.volume = Math.max(b.volume, setVolume(s));
    b.orm = Math.max(b.orm, epley(s.weight ?? 0, s.reps ?? 0));
  }
  return b;
}

export type Medal = 1 | 2 | 3;
export const MEDAL_ICON: Record<Medal, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export interface SetRecord {
  kind: RecordKind;
  medal: Medal;
  value: number;
}

/**
 * Medals for each set of one exercise in one workout, ranked against the same
 * exercise's best values in every earlier workout. Rank 1 = gold, 2 = silver, 3 = bronze.
 * Returns a map from set index to the records it earned.
 */
export function setRecords(
  ex: LoggedExercise,
  earlier: ExerciseBests[]
): Map<number, SetRecord[]> {
  const out = new Map<number, SetRecord[]>();
  const sets = ex.sets;
  const kinds: RecordKind[] = ["weight", "reps", "volume", "orm"];
  for (const kind of kinds) {
    let bestIdx = -1;
    let bestVal = 0;
    sets.forEach((s, i) => {
      if (!s.done || s.kind === "W") return;
      const v =
        kind === "weight"
          ? s.weight ?? 0
          : kind === "reps"
          ? s.reps ?? 0
          : kind === "volume"
          ? setVolume(s)
          : epley(s.weight ?? 0, s.reps ?? 0);
      if (v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
    });
    if (bestIdx < 0 || bestVal <= 0) continue;
    const rank = 1 + earlier.filter((b) => b[kind] >= bestVal).length;
    if (rank <= 3) {
      const list = out.get(bestIdx) ?? [];
      list.push({ kind, medal: rank as Medal, value: bestVal });
      out.set(bestIdx, list);
    }
  }
  return out;
}

/** Earlier bests for an exercise across a workout history (excluding `beforeTime` and later). */
export function earlierBests(
  history: Workout[],
  exerciseId: string,
  beforeTime: number
): ExerciseBests[] {
  const res: ExerciseBests[] = [];
  for (const w of history) {
    if (w.startedAt >= beforeTime) continue;
    for (const e of w.exercises) if (e.exerciseId === exerciseId) res.push(bestsOf(e));
  }
  return res;
}

export function repBucket(reps: number): 0 | 1 | 2 | 3 {
  if (reps <= 3) return 0;
  if (reps <= 7) return 1;
  if (reps <= 12) return 2;
  return 3;
}

export const REP_BUCKETS = ["1–3 reps", "4–7 reps", "8–12 reps", "13+ reps"];

export function fmtKg(n: number): string {
  const r = Math.round(n * 10) / 10;
  return `${r.toLocaleString("en-US")} kg`;
}

export function fmtDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
}

export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function fmtRest(sec: number): string {
  if (!sec) return "No rest";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m} min`;
}
