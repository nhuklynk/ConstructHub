import type { CheckSummary } from "@/types";
import { getT } from "@/lib/i18n/server";

const day = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

/** The first round number at or above max whose half is whole too, so the middle grid line has a clean label. */
function axisTop(max: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return Math.max(2, [1, 2, 4, 6, 8, 10].map((n) => n * unit).find((n) => n >= max)!);
}

function Key({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-xs ${color}`} />
      {children}
    </span>
  );
}

/** Stacked columns, one per day. Hover a day for its numbers; screen readers get them as a table. */
export async function DailyChart({ days }: { days: CheckSummary["days"] }) {
  const t = await getT();
  const top = axisTop(Math.max(...days.map((d) => d.documents + d.drawings)));
  const empty = days.every((d) => d.documents + d.drawings === 0);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Key color="bg-chart-1">{t("dashboard.documents")}</Key>
        <Key color="bg-chart-2">{t("dashboard.drawings")}</Key>
      </div>
      <div aria-hidden className="grid grid-cols-[auto_1fr] gap-x-2 text-xs text-muted-foreground tabular-nums">
        <div className="flex h-52 flex-col justify-between text-right leading-none">
          {[top, top / 2, 0].map((n) => (
            <span key={n} className="-my-1.5">
              {n.toLocaleString(t.locale)}
            </span>
          ))}
        </div>
        <div className="relative h-52">
          <div className="absolute inset-0 flex flex-col justify-between">
            <div className="border-t" />
            <div className="border-t" />
            <div className="border-t border-input" />
          </div>
          {empty && <p className="absolute inset-0 grid place-items-center text-sm"><span className="bg-card px-2">{t("dashboard.noChecks")}</span></p>}
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end gap-0.5 hover:bg-muted">
                {d.drawings > 0 && (
                  <div className="w-3/5 max-w-6 rounded-t bg-chart-2" style={{ height: `${(d.drawings / top) * 100}%` }} />
                )}
                {d.documents > 0 && (
                  <div
                    className={`w-3/5 max-w-6 bg-chart-1 ${d.drawings ? "" : "rounded-t"}`}
                    style={{ height: `${(d.documents / top) * 100}%` }}
                  />
                )}
                <div
                  className={`pointer-events-none absolute top-0 z-10 hidden gap-1 rounded-lg border bg-popover p-2.5 whitespace-nowrap text-popover-foreground shadow-md group-hover:grid ${i < days.length / 2 ? "left-full" : "right-full"}`}
                >
                  <span className="font-medium">{day(d.date)}</span>
                  <Key color="bg-chart-1">{t("dashboard.documents")}: {d.documents}</Key>
                  <Key color="bg-chart-2">{t("dashboard.drawings")}: {d.drawings}</Key>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* A label every 7 days, counted back from today */}
        <div className="col-start-2 mt-2 flex">
          {days.map((d, i) => (
            <span key={d.date} className="flex h-4 min-w-0 flex-1 justify-center whitespace-nowrap">
              {(days.length - 1 - i) % 7 === 0 && day(d.date)}
            </span>
          ))}
        </div>
      </div>
      {/* On a div: a table ignores the 1px height and would stretch the page */}
      <div className="sr-only">
        <table>
          <caption>{t("dashboard.checksPerDayLabel")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("dashboard.date")}</th>
              <th scope="col">{t("dashboard.documents")}</th>
              <th scope="col">{t("dashboard.drawings")}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date}>
                <th scope="row">{day(d.date)}</th>
                <td>{d.documents}</td>
                <td>{d.drawings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const SLICES = [
  { stroke: "stroke-chart-1", key: "bg-chart-1" },
  { stroke: "stroke-chart-2", key: "bg-chart-2" },
  { stroke: "stroke-chart-3", key: "bg-chart-3" },
];

/** Shares of a whole, at most three parts. A part keeps its color whatever the others are. */
export async function DonutChart({ parts, unit }: { parts: { label: string; value: number }[]; unit: string }) {
  const t = await getT();
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const shown = parts.filter((p) => p.value > 0).length;
  const gap = shown > 1 ? 1 : -1; // a lone part overlaps itself, or a hairline shows at the seam
  const share = (value: number) => (total ? (value / total) * 100 : 0);

  return (
    <div className="grid justify-items-center gap-6">
      <div className="relative size-44">
        <svg viewBox="0 0 100 100" fill="none" strokeWidth="14" aria-hidden className="size-full -rotate-90">
          <circle cx="50" cy="50" r="42" className="stroke-muted" />
          {parts.map((p, i) => {
            if (p.value === 0) return null;
            const start = share(parts.slice(0, i).reduce((sum, q) => sum + q.value, 0));
            return (
              <circle
                key={p.label}
                cx="50"
                cy="50"
                r="42"
                pathLength="100"
                strokeDasharray={`${share(p.value) - gap} 100`}
                strokeDashoffset={-start}
                className={`transition-opacity hover:opacity-80 ${SLICES[i]!.stroke}`}
              >
                <title>{`${p.label}: ${p.value} (${Math.round(share(p.value))}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-3xl font-semibold">{total.toLocaleString(t.locale)}</span>
          <span className="text-xs text-muted-foreground">{unit}</span>
        </div>
      </div>
      <ul className="grid w-full gap-2 text-sm">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center justify-between gap-4">
            <Key color={SLICES[i]!.key}>{p.label}</Key>
            <span className="tabular-nums">
              <span className="font-semibold">{p.value}</span>
              <span className="ml-2 inline-block w-10 text-right text-muted-foreground">{Math.round(share(p.value))}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
