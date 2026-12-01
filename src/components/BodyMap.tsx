/**
 * HADMEX's own muscle map: a simple front and back figure whose regions light up
 * by intensity (0..1). Keys are the dataset's muscle names.
 */
type Region = { m: string; cx: number; cy: number; rx: number; ry: number };

const mirror = (m: string, cx: number, cy: number, rx: number, ry: number): Region[] => [
  { m, cx, cy, rx, ry },
  { m, cx: 120 - cx, cy, rx, ry },
];

const FRONT: Region[] = [
  { m: "neck", cx: 60, cy: 34, rx: 6, ry: 5 },
  ...mirror("shoulders", 37, 49, 9, 8),
  ...mirror("chest", 50, 57, 10, 8),
  ...mirror("biceps", 31, 73, 6, 11),
  ...mirror("forearms", 27, 99, 5, 13),
  { m: "abdominals", cx: 60, cy: 85, rx: 10, ry: 19 },
  ...mirror("adductors", 55, 128, 4, 12),
  ...mirror("quadriceps", 47, 142, 8, 22),
  ...mirror("calves", 48, 192, 5, 15),
];

const BACK: Region[] = [
  { m: "traps", cx: 60, cy: 42, rx: 15, ry: 9 },
  ...mirror("shoulders", 37, 49, 9, 8),
  ...mirror("triceps", 31, 73, 6, 11),
  ...mirror("forearms", 27, 99, 5, 13),
  ...mirror("lats", 47, 71, 9, 14),
  { m: "middle back", cx: 60, cy: 63, rx: 5, ry: 12 },
  { m: "lower back", cx: 60, cy: 93, rx: 10, ry: 7 },
  ...mirror("glutes", 51, 115, 10, 9),
  ...mirror("abductors", 39, 117, 4, 8),
  ...mirror("hamstrings", 48, 148, 8, 20),
  ...mirror("calves", 48, 189, 7, 15),
];

function Figure({ regions, values, label }: { regions: Region[]; values: Record<string, number>; label: string }) {
  return (
    <svg viewBox="0 0 120 225" role="img" aria-label={label} style={{ width: "100%", height: "auto" }}>
      {/* silhouette */}
      <g fill="#1d2025" stroke="#2f343b" strokeWidth="1">
        <circle cx="60" cy="17" r="11" />
        <path d="M44 40 Q60 34 76 40 L88 44 Q96 50 96 60 L100 112 L92 113 L86 66 L80 66 L80 106 Q80 116 74 120 L72 210 L62 210 L60 128 L58 210 L48 210 L46 120 Q40 116 40 106 L40 66 L34 66 L28 113 L20 112 L24 60 Q24 50 32 44 Z" />
      </g>
      {regions.map((r, i) => {
        const v = values[r.m] ?? 0;
        return (
          <ellipse
            key={i}
            cx={r.cx}
            cy={r.cy}
            rx={r.rx}
            ry={r.ry}
            fill={v > 0 ? "var(--accent)" : "#2c3037"}
            fillOpacity={v > 0 ? 0.25 + 0.75 * Math.min(1, v) : 1}
          >
            <title>{r.m}</title>
          </ellipse>
        );
      })}
      <text x="60" y="222" textAnchor="middle" fontSize="8" fill="var(--muted)">
        {label}
      </text>
    </svg>
  );
}

export function BodyMap({ values }: { values: Record<string, number> }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxWidth: 320, margin: "0 auto" }}>
      <Figure regions={FRONT} values={values} label="Front" />
      <Figure regions={BACK} values={values} label="Back" />
    </div>
  );
}

/** Primary muscles at full strength, secondary at half. */
export function musclesToValues(primary: string[], secondary: string[] = []): Record<string, number> {
  const v: Record<string, number> = {};
  secondary.forEach((m) => (v[m] = 0.35));
  primary.forEach((m) => (v[m] = 1));
  return v;
}
