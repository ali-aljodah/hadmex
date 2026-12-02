import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type CatalogExercise } from "../db";
import { EXERCISE_IMAGE_BASE } from "../data/source";
import { EXTRA_EXERCISES } from "../data/extra-exercises";

let cache: CatalogExercise[] | null = null;
let loading: Promise<CatalogExercise[]> | null = null;

function loadBuiltIn(): Promise<CatalogExercise[]> {
  if (cache) return Promise.resolve(cache);
  loading ??= import("../data/exercises.json").then((m) => {
    cache = [...EXTRA_EXERCISES, ...(m.default as CatalogExercise[])].sort((a, b) => a.name.localeCompare(b.name));
    return cache;
  });
  return loading;
}

/** All exercises (built-in + the user's own), and a lookup by id. */
export function useCatalog() {
  const [builtIn, setBuiltIn] = useState<CatalogExercise[] | null>(cache);
  const custom = useLiveQuery(() => db.customExercises.toArray(), []);
  useEffect(() => {
    if (!builtIn) loadBuiltIn().then(setBuiltIn);
  }, [builtIn]);
  return useMemo(() => {
    const list = [...(custom ?? []), ...(builtIn ?? [])];
    const byId = new Map(list.map((e) => [e.id, e]));
    return { list, byId, ready: builtIn !== null && custom !== undefined };
  }, [builtIn, custom]);
}

export function imageUrl(ex: CatalogExercise, index = 0): string | null {
  if (ex.custom || ex.id.startsWith("hx-") || ex.images <= index) return null;
  return `${EXERCISE_IMAGE_BASE}${ex.id}/${index}.jpg`;
}

export function youtubeUrl(ex: CatalogExercise): string {
  const q = `${ex.name} exercise proper form`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

/** Muscle groups used by the dataset, in a body-top-to-bottom order. */
export const MUSCLES = [
  "neck",
  "traps",
  "shoulders",
  "chest",
  "biceps",
  "triceps",
  "forearms",
  "lats",
  "middle back",
  "lower back",
  "abdominals",
  "glutes",
  "abductors",
  "adductors",
  "quadriceps",
  "hamstrings",
  "calves",
] as const;

export const EQUIPMENT = [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "body only",
  "kettlebells",
  "bands",
  "e-z curl bar",
  "medicine ball",
  "exercise ball",
  "foam roll",
  "other",
] as const;

export function title(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export const TYPE_LABEL: Record<CatalogExercise["type"], string> = {
  weight_reps: "Weight & Reps",
  bodyweight: "Bodyweight",
  duration: "Duration",
  distance_duration: "Distance & Duration",
};
