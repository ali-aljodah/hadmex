import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { CatalogExercise } from "../db";
import { useCatalog } from "../lib/catalog";
import { FINE_INFO, fineLabel, targetsOf } from "../lib/anatomy";
import { alternativesFor, equipmentLabel } from "../lib/alternatives";
import { MiniMap } from "./BodyMap";
import { Thumb } from "./ui";

/**
 * Exercises that hit the same main muscle, filterable by equipment
 * (e.g. show only machines instead of dumbbells or cables).
 * With `onPick` rows become buttons (used to swap an exercise mid-workout).
 */
export function Alternatives({ ex, onPick, initialEquipment = "" }: { ex: CatalogExercise; onPick?: (e: CatalogExercise) => void; initialEquipment?: string }) {
  const { list } = useCatalog();
  const all = useMemo(() => alternativesFor(ex, list), [ex, list]);
  const [equip, setEquip] = useState(initialEquipment);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach((e) => m.set(e.equipment, (m.get(e.equipment) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);
  const shown = (equip ? all.filter((e) => e.equipment === equip) : all).slice(0, 25);
  const main = targetsOf(ex).primary;

  if (!all.length) return <p className="muted small">No alternatives found.</p>;

  return (
    <div className="stack">
      <div className="small muted">
        Same main muscle · نفس العضلة: <b style={{ color: "#ffb48f" }}>{main.map((f) => FINE_INFO[f].en).join(", ")}</b>
      </div>
      <div className="chips">
        <button className={`chip ${equip === "" ? "on" : ""}`} onClick={() => setEquip("")}>
          All · الكل ({all.length})
        </button>
        {counts.map(([e, n]) => (
          <button key={e} className={`chip ${equip === e ? "on" : ""}`} onClick={() => setEquip(equip === e ? "" : e)}>
            {equipmentLabel(e)} ({n})
          </button>
        ))}
      </div>
      {shown.map((e) => {
        const body = (
          <>
            <Thumb ex={e} size={52} />
            <div className="grow">
              <div className="bold bidi ellipsis" dir="auto">
                {e.name}
              </div>
              <div className="target ellipsis">{targetsOf(e).primary.map(fineLabel).join(" · ")}</div>
              <div className="tiny muted ellipsis">{equipmentLabel(e.equipment)}</div>
            </div>
            <MiniMap targets={targetsOf(e)} height={64} />
          </>
        );
        return onPick ? (
          <button key={e.id} className="list-item" style={{ textAlign: "start" }} onClick={() => onPick(e)}>
            {body}
          </button>
        ) : (
          <Link key={e.id} to={`/exercise/${encodeURIComponent(e.id)}`} className="list-item">
            {body}
          </Link>
        );
      })}
      {equip && shown.length === 0 && <p className="muted small">None with this equipment.</p>}
    </div>
  );
}
