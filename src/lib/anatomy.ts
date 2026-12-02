import type { CatalogExercise } from "../db";
import wgerData from "../data/wger-muscles.json";
import { manualTargets } from "../data/manual-targets";

/** Fine-grained muscles shown on the anatomy map. */
export type Fine =
  | "neck"
  | "traps"
  | "delt_front"
  | "delt_side"
  | "delt_rear"
  | "chest_upper"
  | "chest"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abs"
  | "obliques"
  | "upper_back"
  | "lats"
  | "lower_back"
  | "glutes"
  | "abductors"
  | "adductors"
  | "quads"
  | "hamstrings"
  | "calves"
  | "tibialis"
  | "serratus";

export const FINE_INFO: Record<Fine, { en: string; latin: string }> = {
  neck: { en: "Neck", latin: "Sternocleidomastoid" },
  traps: { en: "Traps", latin: "Upper Trapezius" },
  delt_front: { en: "Front Delts", latin: "Anterior Deltoid" },
  delt_side: { en: "Side Delts", latin: "Lateral Deltoid" },
  delt_rear: { en: "Rear Delts", latin: "Posterior Deltoid" },
  chest_upper: { en: "Upper Chest", latin: "Pectoralis Major, Clavicular Head" },
  chest: { en: "Chest", latin: "Pectoralis Major, Sternal Head" },
  biceps: { en: "Biceps", latin: "Biceps Brachii" },
  triceps: { en: "Triceps", latin: "Triceps Brachii" },
  forearms: { en: "Forearms", latin: "Wrist Flexors & Extensors" },
  abs: { en: "Abs", latin: "Rectus Abdominis" },
  obliques: { en: "Obliques", latin: "External Obliques" },
  upper_back: { en: "Upper Back", latin: "Rhomboids & Middle Trapezius" },
  lats: { en: "Lats", latin: "Latissimus Dorsi" },
  lower_back: { en: "Lower Back", latin: "Erector Spinae" },
  glutes: { en: "Glutes", latin: "Gluteus Maximus" },
  abductors: { en: "Hip Abductors", latin: "Gluteus Medius" },
  adductors: { en: "Adductors", latin: "Adductor Magnus & Longus" },
  quads: { en: "Quads", latin: "Quadriceps Femoris" },
  hamstrings: { en: "Hamstrings", latin: "Biceps Femoris & Semitendinosus" },
  calves: { en: "Calves", latin: "Gastrocnemius & Soleus" },
  tibialis: { en: "Shins", latin: "Tibialis Anterior" },
  serratus: { en: "Serratus", latin: "Serratus Anterior" },
};

/** Draw order for the map: front-to-back so nothing hides another muscle. */
export const FINE_ORDER = Object.keys(FINE_INFO) as Fine[];

export interface Targets {
  primary: Fine[];
  secondary: Fine[];
}

const has = (name: string, re: RegExp) => re.test(name.toLowerCase());

/** Which fine muscles a broad dataset muscle means for this exercise. */
function expand(m: string, name: string, role: "primary" | "secondary", ex: CatalogExercise): Fine[] {
  switch (m) {
    case "chest":
      if (has(name, /incline|low[- ]?to[- ]?high|reverse grip bench/)) return role === "primary" ? ["chest_upper"] : ["chest_upper"];
      if (has(name, /decline|dip|high[- ]?to[- ]?low/)) return ["chest"];
      return role === "primary" ? ["chest"] : ["chest"];
    case "shoulders":
      // Rear first: "rear lateral raise" is a rear-delt move, not a side-delt one.
      if (has(name, /rear|reverse\b.*fl(y|ye|yes|ies)\b|face pull|bent[- ]over (lateral|dumbbell|cable)? ?raise|reverse pec|bent over low-pulley|external rotation/)) return ["delt_rear"];
      if (has(name, /lateral raise|side raise|side lateral|upright row|lu raise|y[- ]raise/)) return ["delt_side"];
      if (has(name, /front raise|front plate|front dumbbell raise|front cable raise/)) return ["delt_front"];
      if (has(name, /press|military|arnold|push[- ]press|jerk|handstand|pike/)) return role === "primary" ? ["delt_front", "delt_side"] : ["delt_front"];
      // As a helper: pushing moves use the front delts, pulling moves use the rear delts.
      if (role === "secondary") return ex.force === "pull" ? ["delt_rear"] : ["delt_front"];
      return ["delt_front", "delt_side", "delt_rear"];
    case "traps":
      return ["traps"];
    case "neck":
      return ["neck"];
    case "middle back":
      return ["upper_back"];
    case "lats":
      return ["lats"];
    case "lower back":
      return ["lower_back"];
    case "biceps":
      return ["biceps"];
    case "triceps":
      return ["triceps"];
    case "forearms":
      return ["forearms"];
    case "abdominals":
      if (has(name, /oblique|twist|side bend|russian|woodchop|wood chop|side plank|windshield|side jackknife|saxon/)) return role === "primary" ? ["obliques", "abs"] : ["obliques"];
      return ["abs"];
    case "glutes":
      return ["glutes"];
    case "abductors":
      return ["abductors"];
    case "adductors":
      return ["adductors"];
    case "quadriceps":
      return ["quads"];
    case "hamstrings":
      return ["hamstrings"];
    case "calves":
      return ["calves"];
    default:
      return [];
  }
}

/** Extra helpers a lifter would expect that the source data leaves out. */
function extras(name: string, t: Targets): void {
  const add = (f: Fine) => {
    if (!t.primary.includes(f) && !t.secondary.includes(f)) t.secondary.push(f);
  };
  const isChestPress = t.primary.some((f) => f === "chest" || f === "chest_upper") && has(name, /press|push[- ]?up|dip/);
  if (isChestPress) {
    add("delt_front");
    add("triceps");
    if (t.primary.includes("chest")) add("chest_upper");
    else add("chest");
  }
  if (t.primary.includes("chest") && has(name, /fly|flye|crossover|pec deck|butterfly/)) {
    add("chest_upper");
    add("delt_front");
  }
  if (t.primary.includes("lats") && has(name, /pulldown|pull-up|pullup|chin|row/)) {
    add("biceps");
    add("delt_rear");
    add("upper_back");
  }
  if (t.primary.includes("upper_back") && has(name, /row/)) {
    add("lats");
    add("delt_rear");
    add("biceps");
  }
  if (t.primary.includes("quads") && has(name, /squat|lunge|leg press|step[- ]?up|split/)) {
    add("glutes");
    add("adductors");
  }
  if (has(name, /deadlift|good morning|hip thrust|glute bridge/) && t.primary.length) {
    add("glutes");
    add("hamstrings");
  }
}

const cache = new Map<string, Targets>();
const WGER = wgerData as Record<string, { p: string[]; s: string[] }>;
const MANUAL = manualTargets as Record<string, Targets>;

/**
 * Broad muscles after cross-checking with wger's open data (when it has the exercise).
 * wger may promote a helper to a main muscle and add helpers, but it can't introduce an
 * unrelated main muscle, so a loose name match can't make things wrong.
 */
function broadMuscles(ex: CatalogExercise): { p: string[]; s: string[] } {
  const w = WGER[ex.id];
  if (!w) return { p: ex.primary, s: ex.secondary };
  const known = new Set([...ex.primary, ...ex.secondary]);
  const p = [...new Set([...ex.primary, ...w.p.filter((m) => known.has(m))])];
  const s = [...new Set([...ex.secondary, ...w.s, ...w.p.filter((m) => !known.has(m))])].filter((m) => !p.includes(m));
  return { p, s };
}

/** Precise main and helper muscles for an exercise. Hand-reviewed entries win. */
export function targetsOf(ex: CatalogExercise): Targets {
  const hit = cache.get(ex.id);
  if (hit) return hit;
  if (MANUAL[ex.id]) {
    cache.set(ex.id, MANUAL[ex.id]);
    return MANUAL[ex.id];
  }
  const name = ex.name;
  const primary: Fine[] = [];
  const secondary: Fine[] = [];
  const push = (list: Fine[], f: Fine) => {
    if (!primary.includes(f) && !secondary.includes(f)) list.push(f);
  };
  const b = ex.custom ? { p: ex.primary, s: ex.secondary } : broadMuscles(ex);
  b.p.forEach((m) => expand(m, name, "primary", ex).forEach((f) => push(primary, f)));
  b.s.forEach((m) => expand(m, name, "secondary", ex).forEach((f) => push(secondary, f)));
  const t = { primary, secondary };
  if (!ex.custom) extras(name, t);
  cache.set(ex.id, t);
  return t;
}

export function fineLabel(f: Fine): string {
  const i = FINE_INFO[f];
  return i.en;
}
