import Dexie, { type EntityTable } from "dexie";

export type ExerciseType = "weight_reps" | "bodyweight" | "duration" | "distance_duration";

/** Set kinds. "N" is a normal working set. */
export type SetKind = "N" | "W" | "F" | "D";

export interface CatalogExercise {
  id: string;
  name: string;
  type: ExerciseType;
  equipment: string;
  primary: string[];
  secondary: string[];
  level: string;
  /** push / pull / static, from the dataset (helps pick front vs rear delts). */
  force?: string | null;
  category: string;
  /** Number of images in the free-exercise-db folder (0.jpg, 1.jpg, ...). */
  images: number;
  steps: string[];
  /** True for exercises the user created. */
  custom?: boolean;
}

export interface CustomExercise extends CatalogExercise {
  custom: true;
}

export interface LoggedSet {
  kind: SetKind;
  weight?: number; // kg
  reps?: number;
  seconds?: number;
  meters?: number;
  rir?: number;
  done: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  restSeconds: number;
  note?: string;
  sets: LoggedSet[];
}

export interface Workout {
  id?: number;
  title: string;
  startedAt: number; // epoch ms
  finishedAt: number;
  bodyWeight?: number;
  note?: string;
  routineId?: number;
  exercises: LoggedExercise[];
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps?: number;
  restSeconds: number;
}

export interface Routine {
  id?: number;
  programId: number;
  name: string;
  order: number;
  exercises: RoutineExercise[];
}

export interface Program {
  id?: number;
  name: string;
  createdAt: number;
  lastUsedAt?: number;
}

export interface Measurement {
  id?: number;
  date: number;
  bodyWeight?: number;
  bodyFat?: number;
  waist?: number;
  chest?: number;
  arm?: number;
  thigh?: number;
}

export interface Favorite {
  exerciseId: string;
}

/** The workout in progress, kept in the database so a refresh or a closed app never loses it. */
export interface ActiveWorkout {
  key: "active";
  title: string;
  startedAt: number;
  routineId?: number;
  exercises: LoggedExercise[];
  restEndsAt?: number;
}

export const db = new Dexie("hadmex") as Dexie & {
  workouts: EntityTable<Workout, "id">;
  programs: EntityTable<Program, "id">;
  routines: EntityTable<Routine, "id">;
  measurements: EntityTable<Measurement, "id">;
  favorites: EntityTable<Favorite, "exerciseId">;
  customExercises: EntityTable<CustomExercise, "id">;
  active: EntityTable<ActiveWorkout, "key">;
};

db.version(1).stores({
  workouts: "++id, startedAt",
  programs: "++id, createdAt",
  routines: "++id, programId, order",
  measurements: "++id, date",
  favorites: "exerciseId",
  customExercises: "id",
  active: "key",
});

// Ask the browser not to evict the data (matters most on iPhone).
if (navigator.storage?.persist) {
  navigator.storage.persist().catch(() => {});
}
