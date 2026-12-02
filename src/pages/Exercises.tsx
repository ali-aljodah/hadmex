import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type CustomExercise, type ExerciseType } from "../db";
import { EQUIPMENT, MUSCLES, TYPE_LABEL, title, useCatalog } from "../lib/catalog";
import { newLoggedExercise, DEFAULT_REST } from "../lib/active";
import { Sheet, Thumb, TopBar } from "../components/ui";
import { MiniMap } from "../components/BodyMap";
import { toEnglishDigits } from "../components/NumInput";
import { muscleLabel } from "../lib/muscles";
import { FINE_INFO, FINE_ORDER, fineLabel, targetsOf, type Fine } from "../lib/anatomy";
import { equipmentLabel } from "../lib/alternatives";

/**
 * Exercise library. With ?pick=log or ?pick=routine:<id> it becomes a multi-select picker
 * that adds the chosen exercises to the active workout or to a routine.
 */
export default function Exercises() {
  const [params] = useSearchParams();
  const pick = params.get("pick");
  const nav = useNavigate();
  const { list, ready } = useCatalog();
  const favs = useLiveQuery(() => db.favorites.toArray(), []);
  const favSet = useMemo(() => new Set((favs ?? []).map((f) => f.exerciseId)), [favs]);
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<string>("");
  const [equip, setEquip] = useState<string>("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((e) => {
      if (onlyFav && !favSet.has(e.id)) return false;
      if (muscle && !targetsOf(e).primary.includes(muscle as Fine)) return false;
      if (equip && e.equipment !== equip) return false;
      if (words.length) {
        const t = targetsOf(e).primary.map((f) => `${FINE_INFO[f].en} ${FINE_INFO[f].latin}`).join(" ");
        const hay = `${e.name} ${e.equipment} ${e.primary.join(" ")} ${t}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      }
      return true;
    });
  }, [list, q, muscle, equip, onlyFav, favSet]);

  async function addChosen() {
    if (!pick || !chosen.length) return;
    if (pick === "log") {
      const items = await Promise.all(chosen.map((id) => newLoggedExercise(id)));
      const a = await db.active.get("active");
      if (a) await db.active.put({ ...a, exercises: [...a.exercises, ...items] });
      nav("/log", { replace: true });
    } else if (pick.startsWith("routine:")) {
      const rid = Number(pick.split(":")[1]);
      const r = await db.routines.get(rid);
      if (r) {
        await db.routines.update(rid, {
          exercises: [...r.exercises, ...chosen.map((id) => ({ exerciseId: id, sets: 3, reps: 10, restSeconds: DEFAULT_REST }))],
        });
      }
      nav(`/routine/${rid}`, { replace: true });
    }
  }

  return (
    <>
      <TopBar
        title={pick ? "Add exercises" : "Exercises"}
        back={!!pick}
        right={
          !pick && (
            <button className="icon-btn" aria-label="Create exercise" onClick={() => setCreating(true)}>
              +
            </button>
          )
        }
      />
      <div className="search stack">
        <input className="input bidi" dir="auto" placeholder="Search by name, muscle or equipment" value={q} onChange={(e) => setQ(toEnglishDigits(e.target.value))} />
        <div className="filter-label">Muscle</div>
        <div className="chips">
          <button className={`chip ${onlyFav ? "on" : ""}`} onClick={() => setOnlyFav(!onlyFav)}>
            ★ Favorites
          </button>
          {FINE_ORDER.map((m) => (
            <button key={m} className={`chip ${muscle === m ? "on" : ""}`} onClick={() => setMuscle(muscle === m ? "" : m)}>
              {fineLabel(m)}
            </button>
          ))}
        </div>
        <div className="filter-label">Equipment</div>
        <div className="chips">
          <button className={`chip ${equip === "" ? "on" : ""}`} onClick={() => setEquip("")}>
            All
          </button>
          {EQUIPMENT.map((x) => (
            <button key={x} className={`chip ${equip === x ? "on" : ""}`} onClick={() => setEquip(equip === x ? "" : x)}>
              {equipmentLabel(x)}
            </button>
          ))}
        </div>
        {(muscle || equip) && (
          <div className="row between small">
            <span className="muted">
              {shown.length} exercise{shown.length === 1 ? "" : "s"}
              {muscle && ` · ${FINE_INFO[muscle as Fine].en}`}
              {equip && ` · ${equipmentLabel(equip)}`}
            </span>
            <button className="btn sm ghost" onClick={() => { setMuscle(""); setEquip(""); }}>
              Clear
            </button>
          </div>
        )}
      </div>

      {!ready && <p className="muted center">Loading…</p>}
      <div className="stack">
        {shown.slice(0, 300).map((e) => {
          const sel = chosen.includes(e.id);
          const body = (
            <>
              <Thumb ex={e} />
              <div className="grow">
                <div className="bold bidi ellipsis" dir="auto">
                  {e.name}
                </div>
                <div className="target ellipsis">{targetsOf(e).primary.map(fineLabel).join(" · ")}</div>
                <div className="tiny muted ellipsis">{equipmentLabel(e.equipment)}</div>
              </div>
              <MiniMap targets={targetsOf(e)} height={74} />
              {favSet.has(e.id) && <span aria-label="favorite">★</span>}
              {pick && <span className={`check ${sel ? "on" : ""}`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>✓</span>}
            </>
          );
          return pick ? (
            <button
              key={e.id}
              className={`list-item ${sel ? "selected" : ""}`}
              style={{ textAlign: "start" }}
              onClick={() => setChosen(sel ? chosen.filter((x) => x !== e.id) : [...chosen, e.id])}
            >
              {body}
            </button>
          ) : (
            <Link key={e.id} to={`/exercise/${encodeURIComponent(e.id)}`} className="list-item">
              {body}
            </Link>
          );
        })}
        {shown.length > 300 && <p className="muted center small">Showing 300 of {shown.length}. Search to narrow down.</p>}
        {ready && shown.length === 0 && <p className="muted center">No exercises match.</p>}
      </div>

      {pick && chosen.length > 0 && (
        <div className="live-bar" style={{ zIndex: 25 }}>
          <button className="btn primary" style={{ pointerEvents: "auto", width: "100%", maxWidth: 536 }} onClick={addChosen}>
            Add {chosen.length} exercise{chosen.length > 1 ? "s" : ""}
          </button>
        </div>
      )}

      <CreateExercise open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

function CreateExercise({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [muscle, setMuscle] = useState<string>("chest");
  const [equip, setEquip] = useState<string>("barbell");
  const [type, setType] = useState<ExerciseType>("weight_reps");
  async function save() {
    if (!name.trim()) return;
    const ex: CustomExercise = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      type,
      equipment: equip,
      primary: [muscle],
      secondary: [],
      level: "custom",
      category: "custom",
      images: 0,
      steps: [],
      custom: true,
    };
    await db.customExercises.add(ex);
    setName("");
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="New exercise">
      <div className="stack">
        <input className="input bidi" dir="auto" placeholder="Exercise name" value={name} onChange={(e) => setName(toEnglishDigits(e.target.value))} />
        <select className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)}>
          {MUSCLES.map((m) => (
            <option key={m} value={m}>
              {muscleLabel(m)}
            </option>
          ))}
        </select>
        <select className="input" value={equip} onChange={(e) => setEquip(e.target.value)}>
          {EQUIPMENT.map((m) => (
            <option key={m} value={m}>
              {title(m)}
            </option>
          ))}
        </select>
        <select className="input" value={type} onChange={(e) => setType(e.target.value as ExerciseType)}>
          {Object.entries(TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="btn primary block" onClick={save} disabled={!name.trim()}>
          Save exercise
        </button>
      </div>
    </Sheet>
  );
}
