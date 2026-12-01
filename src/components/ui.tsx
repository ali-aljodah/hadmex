import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import type { CatalogExercise } from "../db";
import { imageUrl } from "../lib/catalog";

export function TopBar({ title, back, right }: { title: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="topbar">
      {back && (
        <button className="back" aria-label="Back" onClick={() => nav(-1)}>
          ‹
        </button>
      )}
      <h1 className="bidi ellipsis">{title}</h1>
      {right}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  );
}

export function Thumb({ ex, size = 56 }: { ex?: CatalogExercise; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = ex ? imageUrl(ex, 0) : null;
  const style = { width: size, height: size };
  if (!ex || !url || failed) {
    return (
      <div className="thumb empty" style={style}>
        {(ex?.name ?? "?").trim().charAt(0).toUpperCase()}
      </div>
    );
  }
  return <img className="thumb" style={style} src={url} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

/** Flips between the start and end photos of a movement, like a slow GIF. */
export function ExerciseImages({ ex }: { ex: CatalogExercise }) {
  const [frame, setFrame] = useState(0);
  const count = ex.custom ? 0 : ex.images;
  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % count), 1200);
    return () => clearInterval(t);
  }, [count]);
  if (!count) return null;
  return (
    <div className="ex-images">
      {Array.from({ length: count }, (_, i) => (
        <img key={i} src={imageUrl(ex, i) ?? ""} alt={i === 0 ? ex.name : ""} style={{ opacity: i === frame ? 1 : 0 }} />
      ))}
    </div>
  );
}

export function Toast({ text, onDone }: { text: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [text, onDone]);
  return text ? <div className="toast">{text}</div> : null;
}

export function Empty({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="big">{icon}</div>
      {children}
    </div>
  );
}

export function fmtDate(ms: number, withTime = false): string {
  const d = new Date(ms);
  const opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
  if (withTime) Object.assign(opts, { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleString("en-GB", opts);
}
