import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { TYPE_LABEL, title, useCatalog, youtubeUrl } from "../lib/catalog";
import { bestsOf, epley, fmtKg, workingSets } from "../lib/calc";
import { BodyMap, MuscleKey, targetsToValues } from "../components/BodyMap";
import { targetsOf } from "../lib/anatomy";
import { Alternatives } from "../components/Alternatives";
import { LineChart } from "../components/Charts";
import { Empty, ExerciseImages, TopBar, fmtDate } from "../components/ui";

export default function ExerciseDetail() {
  const id = decodeURIComponent(useParams().id ?? "");
  const { byId, ready } = useCatalog();
  const ex = byId.get(id);
  const fav = useLiveQuery(() => db.favorites.get(id), [id]);
  const workouts = useLiveQuery(() => db.workouts.orderBy("startedAt").toArray(), []);
  const [tab, setTab] = useState<"about" | "alt" | "history">("about");
  useEffect(() => {
    setTab("about");
    window.scrollTo(0, 0);
  }, [id]);

  const sessions = useMemo(
    () =>
      (workouts ?? [])
        .map((w) => ({ w, e: w.exercises.find((x) => x.exerciseId === id) }))
        .filter((x): x is { w: (typeof x)["w"]; e: NonNullable<(typeof x)["e"]> } => !!x.e && workingSets(x.e).length > 0),
    [workouts, id]
  );
  const allTime = useMemo(() => {
    const b = { weight: 0, reps: 0, volume: 0, orm: 0 };
    sessions.forEach(({ e }) => {
      const s = bestsOf(e);
      b.weight = Math.max(b.weight, s.weight);
      b.reps = Math.max(b.reps, s.reps);
      b.volume = Math.max(b.volume, s.volume);
      b.orm = Math.max(b.orm, s.orm);
    });
    return b;
  }, [sessions]);

  if (!ready) return <p className="muted center">Loading…</p>;
  if (!ex) return <Empty icon="🤷">Exercise not found.</Empty>;

  async function toggleFav() {
    if (fav) await db.favorites.delete(id);
    else await db.favorites.put({ exerciseId: id });
  }

  return (
    <>
      <TopBar
        title={ex.name}
        back
        right={
          <button className="icon-btn" aria-label={fav ? "Remove favorite" : "Add favorite"} onClick={toggleFav} style={{ color: fav ? "var(--accent)" : undefined }}>
            {fav ? "★" : "☆"}
          </button>
        }
      />
      <div className="tabs" style={{ marginBottom: 12 }}>
        <button className={tab === "about" ? "on" : ""} onClick={() => setTab("about")}>
          About
        </button>
        <button className={tab === "alt" ? "on" : ""} onClick={() => setTab("alt")}>
          Alternatives
        </button>
        <button className={tab === "history" ? "on" : ""} onClick={() => setTab("history")}>
          History ({sessions.length})
        </button>
      </div>

      {tab === "alt" ? (
        <Alternatives ex={ex} />
      ) : tab === "about" ? (
        <div className="stack">
          <div className="card stack">
            <div className="section-title" style={{ margin: 0 }}>
              Muscles worked · العضلات المستهدفة
            </div>
            <BodyMap values={targetsToValues(targetsOf(ex))} />
            <MuscleKey targets={targetsOf(ex)} />
            <button className="btn block" onClick={() => setTab("alt")}>
              ⇄ Same muscle, other equipment · بدائل (جهاز، كيبل، دمبل…)
            </button>
          </div>
          <ExerciseImages ex={ex} />
          <a className="btn block" href={youtubeUrl(ex)} target="_blank" rel="noopener noreferrer">
            ▶ Watch on YouTube
          </a>
          <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            <span className="badge">{TYPE_LABEL[ex.type]}</span>
            <span className="badge">{title(ex.equipment)}</span>
            {ex.level !== "custom" && <span className="badge">{title(ex.level)}</span>}
          </div>
          {ex.steps.length > 0 && (
            <div className="card">
              <div className="section-title" style={{ marginTop: 0 }}>
                How to do it
              </div>
              <ol style={{ margin: 0, paddingInlineStart: 20 }} className="stack small">
                {ex.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      ) : sessions.length === 0 ? (
        <Empty icon="📈">No history yet. Log this exercise in a workout and your records show up here.</Empty>
      ) : (
        <div className="stack">
          <div className="stats" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
            <div className="stat">
              <div className="v">{fmtKg(allTime.orm)}</div>
              <div className="k">Best est. 1RM</div>
            </div>
            <div className="stat">
              <div className="v">{fmtKg(allTime.weight)}</div>
              <div className="k">Heaviest weight</div>
            </div>
            <div className="stat">
              <div className="v">{allTime.reps}</div>
              <div className="k">Most reps</div>
            </div>
            <div className="stat">
              <div className="v">{fmtKg(allTime.volume)}</div>
              <div className="k">Best set volume</div>
            </div>
          </div>
          {allTime.orm > 0 && (
            <div className="card">
              <div className="section-title" style={{ marginTop: 0 }}>
                Estimated 1RM
              </div>
              <LineChart
                data={sessions.map(({ w, e }) => ({
                  label: new Date(w.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
                  value: bestsOf(e).orm,
                }))}
                format={(n) => `${Math.round(n)}kg`}
              />
            </div>
          )}
          {[...sessions].reverse().map(({ w, e }) => (
            <Link key={w.id} to={`/workout/${w.id}`} className="card stack" style={{ gap: 4 }}>
              <div className="row between">
                <b className="bidi ellipsis" dir="auto">
                  {w.title}
                </b>
                <span className="small muted">{fmtDate(w.startedAt)}</span>
              </div>
              {e.sets.map((s, i) => (
                <div key={i} className="small row between">
                  <span>
                    <span className="muted">{s.kind === "N" ? i + 1 : s.kind}</span>{" "}
                    {s.weight != null && `${s.weight}kg × `}
                    {s.reps ?? ""}
                    {s.reps != null && " reps"}
                    {s.seconds != null && ` ${s.seconds}s`}
                    {s.meters != null && ` ${s.meters}m`}
                  </span>
                  {s.weight && s.reps ? <span className="muted">1RM {Math.round(epley(s.weight, s.reps))}</span> : null}
                </div>
              ))}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
