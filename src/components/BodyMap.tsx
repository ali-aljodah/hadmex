import { useId } from "react";
import { MASKS, REGIONS, VIEW_H, VIEW_W, type View } from "../data/anatomy";
import { FINE_INFO, FINE_ORDER, fineLabel, type Fine, type Targets } from "../lib/anatomy";

/**
 * Realistic anatomy map. Body illustration and muscle shapes come from
 * js-rich-body-highlighter (MIT); HADMEX adds finer sub-muscles by clipping them.
 * `values` maps fine muscles to 0..1 (1 = main target, ~0.45 = helper).
 */

const BODY: Record<View, string> = {
  front: `${import.meta.env.BASE_URL}anatomy/male-front.webp`,
  back: `${import.meta.env.BASE_URL}anatomy/male-back.webp`,
};
export const MAIN_COLOR = "#ff3b1f";

function Figure({ view, values, label }: { view: View; values: Partial<Record<Fine, number>>; label?: string }) {
  const uid = useId().replace(/:/g, "");
  // Lighter muscles first so the strongest color ends on top where shapes overlap.
  const lit = FINE_ORDER.filter((f) => (values[f] ?? 0) > 0).sort((a, b) => (values[a] ?? 0) - (values[b] ?? 0));
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={label ?? `${view} view`} style={{ width: "100%", height: "auto", display: "block", isolation: "isolate" }}>
        <image href={BODY[view]} x="0" y="0" width={VIEW_W} height={VIEW_H} preserveAspectRatio="xMidYMid meet" />
        {lit.map((f) => {
          const v = values[f] ?? 0;
          return (REGIONS[f] ?? []).map((reg, i) => {
            const mask = MASKS[reg.mask];
            if (!mask || mask.view !== view) return null;
            const clipId = reg.clip ? `${uid}-${f}-${i}` : undefined;
            return (
              <g key={`${f}-${i}`}>
                {reg.clip && (
                  <clipPath id={clipId}>
                    {reg.clip.map(([x, y, w, h], k) => (
                      <rect key={k} x={x} y={y} width={w} height={h} />
                    ))}
                  </clipPath>
                )}
                <path
                  d={mask.d}
                  fill={MAIN_COLOR}
                  clipPath={clipId ? `url(#${clipId})` : undefined}
                  style={{ mixBlendMode: "multiply", opacity: 0.25 + 0.7 * v }}
                >
                  <title>{`${FINE_INFO[f].en} (${FINE_INFO[f].latin}) · ${FINE_INFO[f].ar}`}</title>
                </path>
              </g>
            );
          });
        })}
      </svg>
      {label && <figcaption className="anat-caption">{label}</figcaption>}
    </figure>
  );
}

export function targetsToValues(t: Targets): Partial<Record<Fine, number>> {
  const v: Partial<Record<Fine, number>> = {};
  t.secondary.forEach((f) => (v[f] = 0.4));
  t.primary.forEach((f) => (v[f] = 1));
  return v;
}

/** Large front + back map on a light panel. */
export function BodyMap({ values }: { values: Partial<Record<Fine, number>> }) {
  return (
    <div className="anat-panel">
      <Figure view="front" values={values} label="Front · أمام" />
      <Figure view="back" values={values} label="Back · خلف" />
    </div>
  );
}

const VIEW_OF: Record<Fine, View[]> = Object.fromEntries(
  FINE_ORDER.map((f) => [f, [...new Set((REGIONS[f] ?? []).map((r) => MASKS[r.mask]?.view).filter(Boolean))] as View[]])
) as Record<Fine, View[]>;

/** Small map for list rows: shows the view(s) where the main muscles are. */
export function MiniMap({ targets, height = 74 }: { targets: Targets; height?: number }) {
  // One view keeps rows tidy: the side of the body where most main muscles are.
  const score = (v: View) => targets.primary.filter((f) => VIEW_OF[f]?.includes(v)).length;
  const views: View[] = [score("back") > score("front") ? "back" : "front"];
  const values = targetsToValues(targets);
  const w = (height * VIEW_W) / VIEW_H;
  return (
    <div className="anat-mini" style={{ height }} aria-label={`Targets: ${targets.primary.map((f) => FINE_INFO[f].en).join(", ")}`}>
      {views.map((v) => (
        <div key={v} style={{ width: w, height }}>
          <Figure view={v} values={values} />
        </div>
      ))}
    </div>
  );
}

/** Lyfta-style list of main and helper muscles, with anatomical and Arabic names. */
export function MuscleKey({ targets }: { targets: Targets }) {
  const row = (title: string, list: Fine[], main: boolean) =>
    list.length > 0 && (
      <div className="stack" style={{ gap: 6 }}>
        <div className="row small muted" style={{ gap: 6 }}>
          <span className="swatch" style={{ background: MAIN_COLOR, opacity: main ? 1 : 0.45, marginTop: 0 }} />
          {title}
        </div>
        {list.map((f) => (
          <div key={f} className={`muscle-line ${main ? "main" : ""}`}>
            <div className="row between" style={{ gap: 8 }}>
              <b>{FINE_INFO[f].en}</b>
              <span className="bidi" dir="rtl">
                {FINE_INFO[f].ar}
              </span>
            </div>
            <div className="tiny muted">{FINE_INFO[f].latin}</div>
          </div>
        ))}
      </div>
    );
  return (
    <div className="stack">
      {row("Primary muscles · العضلات الرئيسية", targets.primary, true)}
      {row("Secondary muscles · العضلات الثانوية", targets.secondary, false)}
    </div>
  );
}

export { fineLabel };
