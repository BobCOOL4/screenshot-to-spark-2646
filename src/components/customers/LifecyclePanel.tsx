import { ChevronRight } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { SimMark } from "@/components/common/SimMark";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { lifecycleStats } from "@/lib/customers";
import { cn } from "@/lib/utils";
import { Section } from "./shared";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const TONE = ["bg-primary/70", "bg-warning", "bg-primary", "bg-primary", "bg-success/80", "bg-success", "bg-muted-foreground/60"];

export function LifecyclePanel({ onPick }: { onPick: (bucket: string) => void }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const stats = lifecycleStats(state.customers, today);
  const max = Math.max(...stats.map((s) => s.reached), 1);
  return (
    <div className="space-y-4">
      <Section title={<span className="flex items-center gap-2">{tr("uc.lc.title")} <SimMark /></span>}>
        <p className="mb-4 text-sm text-muted-foreground">{tr("uc.lc.desc")}</p>
        <div className="grid gap-2 md:grid-cols-7">
          {stats.map((s, i) => (
            <button key={s.bucket} type="button" onClick={() => onPick(s.bucket)} data-testid={`lc-${s.bucket}`}
              className="group relative rounded-lg border bg-background p-3 text-left transition hover:border-primary hover:shadow-sm">
              <div className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                <span className="truncate">{i + 1}. {tr(`uc.b.${s.bucket}`)}</span>
                {i < stats.length - 1 && <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 md:block" />}
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{s.count}</div>
              <div className="text-xs text-muted-foreground">{tr("uc.lc.share")} {pct(s.share)}</div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full", TONE[i])} style={{ width: `${(s.reached / max) * 100}%` }} />
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">{tr("uc.lc.reached")} {s.reached}</div>
              <div className="mt-1 text-[11px] font-medium text-primary">{s.conversion === null ? "—" : `→ ${pct(s.conversion)}`}</div>
            </button>
          ))}
        </div>
      </Section>
      <Section title={tr("uc.lc.title")}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {["", "uc.lc.count", "uc.lc.share", "uc.lc.reached", "uc.lc.conv", "uc.lc.lost", "uc.lc.avg", ""].map((h, i) => <TableHead key={i} className="whitespace-nowrap">{h ? tr(h) : ""}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.map((s) => (
                <TableRow key={s.bucket}>
                  <TableCell className="font-medium">{tr(`uc.b.${s.bucket}`)}</TableCell>
                  <TableCell className="tabular-nums">{s.count}</TableCell>
                  <TableCell className="tabular-nums">{pct(s.share)}</TableCell>
                  <TableCell className="tabular-nums">{s.reached}</TableCell>
                  <TableCell className="tabular-nums">{s.conversion === null ? "—" : pct(s.conversion)}</TableCell>
                  <TableCell className="tabular-nums">{s.lost ?? "—"}</TableCell>
                  <TableCell className="tabular-nums">{tr("uc.lc.days", { n: s.avgDays })}</TableCell>
                  <TableCell><Button size="sm" variant="outline" className="h-7" onClick={() => onPick(s.bucket)}>{tr("uc.lc.view")}</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{tr("uc.lc.rule")}</p>
      </Section>
    </div>
  );
}
