/** Display names for the dataset's broad muscle groups. */
const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function muscleEn(m: string): string {
  return cap(m);
}

/** "Middle Back" */
export function muscleLabel(m: string): string {
  return cap(m);
}
