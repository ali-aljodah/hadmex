import { useRef, useState } from "react";
import { db } from "../db";
import { Toast, TopBar } from "../components/ui";

const TABLES = ["workouts", "programs", "routines", "measurements", "favorites", "customExercises"] as const;

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function exportBackup() {
    const data: Record<string, unknown> = { app: "HADMEX", version: 1, exportedAt: new Date().toISOString() };
    for (const t of TABLES) data[t] = await db.table(t).toArray();
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hadmex-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast("Backup saved");
  }

  async function importBackup(file: File) {
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== "HADMEX") throw new Error("Not a HADMEX backup file");
      if (!confirm("Replace all data on this device with the backup?")) return;
      await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
        for (const t of TABLES) {
          await db.table(t).clear();
          if (Array.isArray(data[t])) await db.table(t).bulkAdd(data[t]);
        }
      });
      setToast("Backup restored");
    } catch (e) {
      alert(`Could not restore: ${(e as Error).message}`);
    }
  }

  return (
    <>
      <TopBar title="Settings" back />
      <div className="section-title">Your data</div>
      <div className="card stack">
        <p className="small muted" style={{ margin: 0 }}>
          Everything is stored only on this device. Save a backup now and then, and before changing phones.
        </p>
        <button className="btn block" onClick={exportBackup}>
          ⬇ Save backup file
        </button>
        <button className="btn block" onClick={() => fileRef.current?.click()}>
          ⬆ Restore from backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importBackup(f);
            e.target.value = "";
          }}
        />
      </div>

      <div className="section-title">About</div>
      <div className="card stack small">
        <div>
          <b className="brand">
            HAD<b>MEX</b>
          </b>{" "}
          <span className="muted">v0.1 · personal workout tracker</span>
        </div>
        <div className="muted">
          Exercise photos and instructions:{" "}
          <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
            free-exercise-db
          </a>{" "}
          (public domain).
        </div>
        <div className="muted">
          Anatomy illustrations and muscle shapes:{" "}
          <a href="https://github.com/crmapache/js-rich-body-highlighter" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
            js-rich-body-highlighter
          </a>{" "}
          (MIT).
        </div>
        <div className="muted">
          Muscle cross-check data:{" "}
          <a href="https://wger.de" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
            wger
          </a>{" "}
          exercise database (CC-BY-SA 3.0/4.0 and CC0, by wger contributors).
        </div>
        <div className="muted">Estimated 1RM uses the Epley formula: weight × (1 + reps ÷ 30).</div>
      </div>
      <Toast text={toast} onDone={() => setToast(null)} />
    </>
  );
}
