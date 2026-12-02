import type { CatalogExercise } from "../db";
import { targetsOf } from "./anatomy";

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** "E-Z Curl Bar" */
export function equipmentLabel(e: string): string {
  return cap(e);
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
