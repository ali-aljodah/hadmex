import { muscleLabel } from "../lib/muscles";

/**
 * HADMEX's own anatomical muscle map (front + back). Each muscle is drawn once for the
 * figure's left side and mirrored. Values are 0..1 intensity per dataset muscle name.
 */

type Part = { m: string; d: string; mirror?: boolean };

const SILHOUETTE = [
  // head + neck
  "M100 8c-12 0-20 10-20 24s8 26 20 26 20-12 20-26-8-24-20-24z",
  "M88 50h24l4 20H84z",
  // torso
  "M64 70q36-10 72 0l8 22q-8 40-12 100-32 16-64 0-4-60-12-100z",
  // pelvis + legs
  "M70 186q-8 56-4 116-6 40 2 82h20q6-42 4-82 6-50 8-90 2 40 8 90-2 40 4 82h20q8-42 2-82 4-60-4-116-32 14-60 0z",
];
// arms (left; mirrored)
const ARM = "M64 72q-22 4-22 38-2 40-8 90-2 16 6 24h12q6-40 10-72 6-30 8-56z";

const FRONT: Part[] = [
  { m: "neck", d: "M91 52l9 16-4 3-9-13z", mirror: true },
  { m: "traps", d: "M88 62q-12 4-22 10h24z", mirror: true },
  { m: "shoulders", d: "M66 72q-17 2-21 20 0 12 6 18 8-14 21-24z", mirror: true },
  { m: "chest", d: "M73 79q14-5 27-3v36q-14 7-28-2-8-10 1-31z", mirror: true },
  { m: "biceps", d: "M50 113q-6 16-4 35 6 8 12 0 4-18 0-35z", mirror: true },
  { m: "forearms", d: "M45 157q-8 24-6 50h10q8-26 7-48z", mirror: true },
  { m: "abdominals", d: "M99 117H89q-4 34 0 74l10 5z", mirror: true },
  { m: "abdominals", d: "M86 119q-10 22-6 62l8 6q-4-36-2-68z", mirror: true },
  { m: "abductors", d: "M76 190q-7 8-6 28l8-14z", mirror: true },
  { m: "quadriceps", d: "M79 202q-12 40-8 90 10 10 21 0 6-42 4-82z", mirror: true },
  { m: "adductors", d: "M97 206l3 6v50q-4 8-8 6 5-30 5-62z", mirror: true },
  { m: "calves", d: "M73 312q-6 28 0 60h8q6-32 3-60z", mirror: true },
];

const BACK: Part[] = [
  { m: "traps", d: "M100 54L80 69q-8 4-14 5l34 54z", mirror: true },
  { m: "shoulders", d: "M66 72q-17 2-21 20 0 12 6 18 8-14 21-24z", mirror: true },
  { m: "triceps", d: "M50 111q-8 18-4 39h12q4-20 0-39z", mirror: true },
  { m: "forearms", d: "M45 157q-8 24-6 50h10q8-26 7-48z", mirror: true },
  { m: "lats", d: "M72 92q-6 28 4 68l20 10q-6-40-12-70z", mirror: true },
  { m: "middle back", d: "M100 96l-14 4q4 24 10 40h4z", mirror: true },
  { m: "lower back", d: "M100 150l-10 2q-2 18 2 36l8 2z", mirror: true },
  { m: "glutes", d: "M100 194q-22-4-28 16 2 24 28 26z", mirror: true },
  { m: "abductors", d: "M72 194q-8 10-4 26l6-10z", mirror: true },
  { m: "hamstrings", d: "M74 240q-6 30 0 60h20q6-30 4-60z", mirror: true },
  { m: "calves", d: "M72 310q-8 20-2 46 8 10 16-2 4-24 0-44z", mirror: true },
];

const MIRROR = "translate(200 0) scale(-1 1)";
const OFF = "#343a43";

function color(v: number) {
  if (v <= 0) return { fill: OFF, opacity: 1 };
  if (v >= 0.99) return { fill: "var(--accent)", opacity: 1 };
  return { fill: "var(--accent)", opacity: 0.3 + 0.55 * v };
}

function Figure({ parts, values, label, outline }: { parts: Part[]; values: Record<string, number>; label?: string; outline: boolean }) {
  return (
    <svg viewBox="0 0 200 400" role="img" aria-label={label ?? "Muscle map"} style={{ width: "100%", height: "auto", display: "block" }}>
      <g fill="#1f2328" stroke={outline ? "#3a404a" : "none"} strokeWidth="1.5">
        {SILHOUETTE.map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={ARM} />
        <path d={ARM} transform={MIRROR} />
      </g>
      {parts.map((p, i) => {
        const c = color(values[p.m] ?? 0);
        const common = { d: p.d, fill: c.fill, fillOpacity: c.opacity, stroke: "#14161a", strokeWidth: 1.2, strokeLinejoin: "round" as const };
        return (
          <g key={i}>
            <path {...common}>
              <title>{muscleLabel(p.m)}</title>
            </path>
            {p.mirror && (
              <path {...common} transform={MIRROR}>
                <title>{muscleLabel(p.m)}</title>
              </path>
            )}
          </g>
        );
      })}
      {label && (
        <text x="100" y="398" textAnchor="middle" fontSize="14" fill="var(--muted)">
          {label}
        </text>
      )}
    </svg>
  );
}

/** Large front/back map with labels. */
export function BodyMap({ values }: { values: Record<string, number> }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 300, margin: "0 auto" }}>
      <Figure parts={FRONT} values={values} label="Front · أمام" outline />
      <Figure parts={BACK} values={values} label="Back · خلف" outline />
    </div>
  );
}

/** Small front/back map for list rows. Shows only the views that have a highlighted muscle. */
export function MiniMap({ primary, secondary = [], height = 56 }: { primary: string[]; secondary?: string[]; height?: number }) {
  const values = musclesToValues(primary, secondary);
  // Pick views by the main muscles so the highlighted part is what you see.
  const front = FRONT.some((p) => primary.includes(p.m));
  const back = BACK.some((p) => primary.includes(p.m));
  const views = [front && FRONT, back && BACK].filter(Boolean) as Part[][];
  if (!views.length) views.push(FRONT);
  return (
    <div className="mini-map" style={{ height, display: "flex", gap: 2 }} aria-label={`Targets: ${primary.map(muscleLabel).join(", ")}`}>
      {views.map((parts, i) => (
        <div key={i} style={{ height, width: height / 2 }}>
          <Figure parts={parts} values={values} outline={false} />
        </div>
      ))}
    </div>
  );
}

/** Color key + the named muscles, English and Arabic. */
export function MuscleKey({ primary, secondary = [] }: { primary: string[]; secondary?: string[] }) {
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="muscle-row">
        <span className="swatch" style={{ background: "var(--accent)" }} />
        <span className="muted small" style={{ minWidth: 92 }}>
          Main · رئيسية
        </span>
        <span className="row" style={{ flexWrap: "wrap", gap: 6 }}>
          {primary.map((m) => (
            <span key={m} className="muscle-chip main">
              {muscleLabel(m)}
            </span>
          ))}
        </span>
      </div>
      {secondary.length > 0 && (
        <div className="muscle-row">
          <span className="swatch" style={{ background: "var(--accent)", opacity: 0.5 }} />
          <span className="muted small" style={{ minWidth: 92 }}>
            Helper · مساعدة
          </span>
          <span className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            {secondary.map((m) => (
              <span key={m} className="muscle-chip">
                {muscleLabel(m)}
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

/** Primary muscles at full strength, secondary lighter. */
export function musclesToValues(primary: string[], secondary: string[] = []): Record<string, number> {
  const v: Record<string, number> = {};
  secondary.forEach((m) => (v[m] = 0.45));
  primary.forEach((m) => (v[m] = 1));
  return v;
}
