// Matches wger exercises (open data, CC-BY-SA / CC0) to HADMEX's catalog by name and
// writes their primary/secondary muscles as src/data/wger-muscles.json.
// Usage: node scripts/build-wger.mjs <folder with wger exerciseinfo page*.json>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/build-wger.mjs <wger dir>");
  process.exit(1);
}
const wger = readdirSync(dir)
  .filter((f) => /^page\d+\.json$/.test(f))
  .flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")).results);
const catalog = JSON.parse(readFileSync("src/data/exercises.json", "utf8"));

// wger muscle → the dataset's broad muscle names (HADMEX refines these further by exercise name).
const MUSCLE = {
  "Biceps brachii": "biceps",
  Brachialis: "biceps",
  "Anterior deltoid": "shoulders",
  "Pectoralis major": "chest",
  "Triceps brachii": "triceps",
  "Rectus abdominis": "abdominals",
  "Obliquus externus abdominis": "abdominals",
  Gastrocnemius: "calves",
  Soleus: "calves",
  "Gluteus maximus": "glutes",
  Trapezius: "traps",
  "Quadriceps femoris": "quadriceps",
  "Biceps femoris": "hamstrings",
  "Latissimus dorsi": "lats",
};

const SYN = [
  [/\bdb\b/g, "dumbbell"],
  [/\bbb\b/g, "barbell"],
  [/\bdumbbells\b/g, "dumbbell"],
  [/\bpull[ -]?downs?\b/g, "pulldown"],
  [/\bpush[ -]?ups?\b/g, "pushup"],
  [/\bpull[ -]?ups?\b/g, "pullup"],
  [/\bchin[ -]?ups?\b/g, "chinup"],
  [/\bsit[ -]?ups?\b/g, "situp"],
  [/\bflyes\b|\bflys\b|\bflies\b/g, "fly"],
  [/\bcurls\b/g, "curl"],
  [/\braises\b/g, "raise"],
  [/\brows\b/g, "row"],
  [/\bpresses\b/g, "press"],
  [/\bsquats\b/g, "squat"],
  [/\blunges\b/g, "lunge"],
  [/\bextensions\b/g, "extension"],
  [/\bsz[ -]?bar\b|\bez[ -]?bar\b|\be-z curl bar\b/g, "ezbar"],
];
const KEY = new Set(["decline", "incline", "hack", "front", "reverse", "wrist", "hammer", "preacher", "overhead", "close", "wide", "rear", "lateral", "upright", "sumo", "romanian", "stiff", "goblet", "split", "jump", "calf", "leg", "shrug", "fly", "pullover", "kickback", "skullcrusher", "crunch", "twist", "side", "underhand"]);
const STOP = new Set(["the", "with", "on", "a", "and", "to", "of", "-", "exercise"]);
function tokens(name) {
  let s = name.toLowerCase().replace(/&/g, " and ").replace(/[()/,.'’]/g, " ");
  for (const [re, to] of SYN) s = s.replace(re, to);
  return new Set(s.split(/[\s-]+/).filter((t) => t && !STOP.has(t)));
}
function jaccard(a, b) {
  let inter = 0;
  a.forEach((t) => b.has(t) && inter++);
  return inter / (a.size + b.size - inter);
}
const EQUIP = {
  barbell: ["Barbell"],
  dumbbell: ["Dumbbell"],
  "e-z curl bar": ["SZ-Bar"],
  kettlebells: ["Kettlebell"],
  "body only": ["none (bodyweight exercise)", "Pull-up bar", "Gym mat"],
  "exercise ball": ["Swiss Ball"],
};
function equipmentOk(free, w) {
  const names = w.equipment.map((e) => e.name).filter((n) => !["Bench", "Incline bench"].includes(n));
  if (!names.length || !EQUIP[free]) return true;
  return names.some((n) => EQUIP[free].includes(n));
}

const wg = wger
  .map((w) => {
    const en = w.translations.find((t) => t.language === 2);
    return en && w.muscles.length ? { w, name: en.name, tok: tokens(en.name) } : null;
  })
  .filter(Boolean);

const out = {};
let exact = 0;
let fuzzy = 0;
for (const ex of catalog) {
  const tk = tokens(ex.name);
  let best = null;
  for (const c of wg) {
    if (!equipmentOk(ex.equipment, c.w)) continue;
    // Words that change which muscles work must appear on both sides or neither.
    if ([...KEY].some((k) => tk.has(k) !== c.tok.has(k))) continue;
    const s = jaccard(tk, c.tok);
    if (!best || s > best.s) best = { s, c };
  }
  if (!best || best.s < 0.66) continue;
  best.s === 1 ? exact++ : fuzzy++;
  const map = (list) => [...new Set(list.map((m) => MUSCLE[m.name]).filter(Boolean))];
  const p = map(best.c.w.muscles);
  const s = map(best.c.w.muscles_secondary).filter((m) => !p.includes(m));
  if (!p.length) continue;
  out[ex.id] = { p, s, w: best.c.w.id, n: best.c.name };
}
writeFileSync("src/data/wger-muscles.json", JSON.stringify(out));
console.log(`matched ${Object.keys(out).length} of ${catalog.length} (exact ${exact}, fuzzy ${fuzzy})`);
