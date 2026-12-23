import { CircleAlertIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Finding } from "@/types";
import { useT } from "@/hooks/use-t";

const SEVERITY = {
  error: { label: "finding.error", icon: CircleAlertIcon, badge: "destructive" },
  warning: { label: "finding.warning", icon: TriangleAlertIcon, badge: "warning" },
  info: { label: "finding.info", icon: InfoIcon, badge: "secondary" },
} as const;

const ORDER = { error: 0, warning: 1, info: 2 } as const;

type ListProps = { findings: Finding[]; items: { code: string; name: string }[] };

/** Dossier check results, errors first, each with its checklist item and suggested fix. Notes fold away when something more serious is listed. */
export function FindingList({ findings, items }: ListProps) {
  const t = useT();
  const notes = findings.filter((f) => f.severity === "info");
  const serious = findings.filter((f) => f.severity !== "info").toSorted((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  if (serious.length === 0) return <Rows findings={notes} items={items} />;
  if (notes.length === 0) return <Rows findings={serious} items={items} />;
  return (
    <div className="grid gap-3">
      <Rows findings={serious} items={items} />
      <details className="grid gap-2">
        <summary className="w-fit cursor-pointer py-1 text-sm font-medium">{t("finding.showInfo", { n: notes.length })}</summary>
        <Rows findings={notes} items={items} />
      </details>
    </div>
  );
}

function Rows({ findings, items }: ListProps) {
  const t = useT();
  return (
    <ul className="divide-y rounded-lg border">
      {findings.map((f, i) => {
        const { label, icon: Icon, badge } = SEVERITY[f.severity];
        return (
          <li key={i} className="grid gap-x-3 gap-y-1.5 p-3 text-sm sm:grid-cols-[6rem_1fr]">
            <Badge variant={badge}>
              <Icon aria-hidden />
              {t(label)}
            </Badge>
            <div className="grid min-w-0 gap-0.5 wrap-anywhere">
              <p className="font-medium">{f.message}</p>
              <p className="text-xs text-muted-foreground">
                {f.itemCode && `${f.itemCode} · ${items.find((it) => it.code === f.itemCode)?.name ?? ""} — `}
                {t("finding.suggestion", { text: f.suggestion })}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const COUNTS = [
  { severity: "error", label: "finding.errorCount", variant: "destructive" },
  { severity: "warning", label: "finding.warningCount", variant: "warning" },
  { severity: "info", label: "finding.infoCount", variant: "secondary" },
] as const;

/** How many findings there are of each severity. */
export function FindingCounts({ findings }: { findings: Finding[] }) {
  const t = useT();
  return COUNTS.map(({ severity, label, variant }) => {
    const count = findings.filter((f) => f.severity === severity).length;
    return (
      count > 0 && (
        <Badge key={severity} variant={variant} className="h-7 px-3 text-sm">
          {t(label, { n: count })}
        </Badge>
      )
    );
  });
}
