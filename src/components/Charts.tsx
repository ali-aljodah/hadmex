export interface Point {
  label: string;
  value: number;
}

const W = 320;
const H = 150;
const PAD = { l: 8, r: 8, t: 18, b: 22 };

export function BarChart({ data, format = (n) => String(Math.round(n)) }: { data: Point[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const bw = iw / Math.max(1, data.length);
  const every = Math.ceil(data.length / 6);
  const peak = data.reduce((a, d, i) => (d.value > data[a].value ? i : a), 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img">
      <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + ih} y2={PAD.t + ih} stroke="var(--line)" />
      {data.map((d, i) => {
        const h = (d.value / max) * ih;
        const x = PAD.l + i * bw + bw * 0.15;
        return (
          <g key={i}>
            <rect x={x} y={PAD.t + ih - h} width={bw * 0.7} height={Math.max(h, d.value ? 2 : 0)} rx={3} fill="var(--accent)" opacity={i === peak ? 1 : 0.7}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </rect>
            {i % every === 0 && (
              <text x={x + bw * 0.35} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--muted)">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
      {data.length > 0 && data[peak].value > 0 && (
        <text
          x={Math.min(W - PAD.r - 14, Math.max(PAD.l + 14, PAD.l + peak * bw + bw / 2))}
          y={PAD.t + ih - (data[peak].value / max) * ih - 5}
          fontSize="9"
          textAnchor="middle"
          fill="var(--text)"
        >
          {format(data[peak].value)}
        </text>
      )}
    </svg>
  );
}

export function LineChart({ data, format = (n) => String(Math.round(n)) }: { data: Point[]; format?: (n: number) => string }) {
  if (data.length === 0) return null;
  const vals = data.map((d) => d.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const iw = W - PAD.l - PAD.r - 30;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - ((v - min) / span) * ih;
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img">
      <line x1={PAD.l} x2={PAD.l + iw} y1={PAD.t + ih} y2={PAD.t + ih} stroke="var(--line)" />
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (
        <circle key={i} cx={x(i)} cy={y(d.value)} r={3} fill="var(--accent)">
          <title>{`${d.label}: ${format(d.value)}`}</title>
        </circle>
      ))}
      <text x={x(data.length - 1) + 6} y={y(last.value) + 3} fontSize="10" fill="var(--text)">
        {format(last.value)}
      </text>
      <text x={PAD.l} y={H - 6} fontSize="9" fill="var(--muted)">
        {data[0].label}
      </text>
      {data.length > 1 && (
        <text x={PAD.l + iw} y={H - 6} fontSize="9" textAnchor="end" fill="var(--muted)">
          {last.label}
        </text>
      )}
    </svg>
  );
}
