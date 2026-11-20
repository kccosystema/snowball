/** Lightweight, dependency-free charts. Single-series, navy marks, hover via <title> + CSS. */

export function DailyBars({ data }: { data: { date: string; clicks: number; registrations: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.clicks));
  const W = 720;
  const PLOT = W - 32; // room for axis labels on the right
  const H = 180;
  const gap = 2;
  const bw = PLOT / data.length - gap;
  const ticks = [0, Math.round(max / 2), max];
  const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <figure>
      <svg viewBox={`0 -8 ${W} ${H + 32}`} className="h-auto w-full" role="img" aria-label={`Daily human clicks, last 30 days. Peak ${max}.`}>
        {ticks.map((t) => {
          const y = H - (t / max) * H;
          return (
            <g key={t}>
              <line x1={0} x2={PLOT} y1={y} y2={y} stroke="#071351" strokeOpacity={0.08} />
              <text x={W} y={y + 4} textAnchor="end" fontSize={11} fill="#4f5675">
                {t}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.clicks / max) * H;
          const x = i * (bw + gap);
          return (
            <g key={d.date} className="group">
              <rect x={x} y={0} width={bw + gap} height={H} fill="transparent" />
              <rect x={x} y={H - h} width={bw} height={Math.max(h, d.clicks ? 2 : 0)} rx={Math.min(4, bw / 2)} className="fill-navy group-hover:fill-gold" />
              <title>{`${fmt(d.date)}: ${d.clicks} clicks, ${d.registrations} registrations`}</title>
            </g>
          );
        })}
        <text x={0} y={H + 18} fontSize={11} fill="#4f5675">
          {fmt(data[0].date)}
        </text>
        <text x={PLOT} y={H + 18} fontSize={11} fill="#4f5675" textAnchor="end">
          Today
        </text>
      </svg>
    </figure>
  );
}

export function HBarList({ rows, valueLabel }: { rows: { label: string; value: number; sub?: string }[]; valueLabel: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.value} ${valueLabel}`}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-bold text-ink">{r.label}</span>
            <span className="tabular-nums text-ink">
              {r.value} <span className="text-ink-muted">{valueLabel}</span>
              {r.sub && <span className="text-ink-muted"> · {r.sub}</span>}
            </span>
          </div>
          <div className="mt-1 h-2.5 rounded-full bg-navy-100">
            <div className="h-2.5 rounded-full bg-navy transition-all" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
