/** English + Arabic names for the dataset's muscle groups. */
export const MUSCLE_AR: Record<string, string> = {
  neck: "الرقبة",
  traps: "الترابيس",
  shoulders: "الأكتاف",
  chest: "الصدر",
  biceps: "البايسبس",
  triceps: "الترايسبس",
  forearms: "الساعد",
  lats: "المجنص (الظهر العريض)",
  "middle back": "منتصف الظهر",
  "lower back": "أسفل الظهر",
  abdominals: "البطن",
  glutes: "المؤخرة",
  abductors: "الفخذ الخارجي",
  adductors: "الفخذ الداخلي",
  quadriceps: "الفخذ الأمامي",
  hamstrings: "الفخذ الخلفي",
  calves: "السمانة",
};

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function muscleEn(m: string): string {
  return cap(m);
}

export function muscleAr(m: string): string {
  return MUSCLE_AR[m] ?? m;
}

/** "Chest · الصدر" */
export function muscleLabel(m: string): string {
  return MUSCLE_AR[m] ? `${cap(m)} · ${MUSCLE_AR[m]}` : cap(m);
}
