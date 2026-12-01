import type { CatalogExercise } from "../db";
import { targetsOf } from "./anatomy";

export const EQUIPMENT_AR: Record<string, string> = {
  machine: "جهاز",
  cable: "كيبل (حبل)",
  dumbbell: "دمبل",
  barbell: "بار حديد",
  "body only": "وزن الجسم",
  kettlebells: "كيتل بل",
  bands: "مطاط",
  "e-z curl bar": "بار زد",
  "medicine ball": "كرة طبية",
  "exercise ball": "كرة تمارين",
  "foam roll": "فوم رول",
  other: "أخرى",
};

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** "Machine · جهاز" */
export function equipmentLabel(e: string): string {
  return EQUIPMENT_AR[e] ? `${cap(e)} · ${EQUIPMENT_AR[e]}` : cap(e);
}

/**
 * Exercises that train the same main muscle, best matches first.
 * Score: shared main muscles count most, then shared helpers; stretches only match stretches.
 */
export function alternativesFor(ex: CatalogExercise, list: CatalogExercise[]): CatalogExercise[] {
  const t = targetsOf(ex);
  if (!t.primary.length) return [];
  const isStretch = ex.category === "stretching";
  const scored: { e: CatalogExercise; s: number }[] = [];
  for (const e of list) {
    if (e.id === ex.id) continue;
    if ((e.category === "stretching") !== isStretch) continue;
    const o = targetsOf(e);
    const sharedMain = o.primary.filter((f) => t.primary.includes(f)).length;
    if (!sharedMain) continue;
    const sharedHelp = o.secondary.filter((f) => t.secondary.includes(f)).length;
    const extraMain = o.primary.filter((f) => !t.primary.includes(f)).length;
    const s = sharedMain * 4 + sharedHelp - extraMain * 2 + (o.primary[0] === t.primary[0] ? 2 : 0) + (e.type === ex.type ? 1 : 0);
    scored.push({ e, s });
  }
  return scored.sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name)).map((x) => x.e);
}
