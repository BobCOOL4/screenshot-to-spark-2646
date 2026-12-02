import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusTag, type Tone } from "@/components/common/StatusTag";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { KycBlocker, Strategy } from "@/lib/mock/types";
import type { Intent, PoolStatus } from "@/lib/kyc";
import { cn } from "@/lib/utils";

export const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;
export const ALL = "__all";

const POOL_TONE: Record<PoolStatus, Tone> = {
  to_identify: "neutral", to_guide: "info", following: "info", waiting_reply: "warning", waiting_materials: "warning", passed: "success", human: "warning", blocked: "danger",
};
export function PoolTag({ s }: { s: PoolStatus }) {
  const { tr } = useI18n();
  return <StatusTag value={s} label={tr(`ps.${s}`)} tone={POOL_TONE[s]} />;
}
const BL_TONE: Record<KycBlocker, Tone> = { materials: "warning", address: "warning", rejected: "danger", process: "info", trust: "neutral", stalled: "neutral" };
export function BlockerTag({ b, manual }: { b: KycBlocker; manual?: boolean | undefined }) {
  const { tr } = useI18n();
  return <StatusTag value={b} label={`${tr(`kb.${b}`)}${manual ? ` · ${tr("k.manual")}` : ""}`} tone={BL_TONE[b]} />;
}
const IN_TONE: Record<Intent, Tone> = { high: "danger", medium: "warning", low: "neutral", review: "info" };
export function IntentTag({ i }: { i: Intent }) {
  const { tr } = useI18n();
  return <StatusTag value={i} label={tr(`in.${i}`)} tone={IN_TONE[i]} />;
}

/** Localised strategy text: preset English copy until an operator edits it. */
export function useStrategyText() {
  const { lang } = useI18n();
  return (st: Strategy | undefined, f: "name" | "description" | "audience" | "trigger" | "content") => {
    if (!st) return "—";
    if (lang === "en" && st.en) return st.en[f];
    return (f === "description" ? st.description ?? st.rationale : f === "content" ? st.content ?? st.action : st[f]) ?? "—";
  };
}
export function useStrategyName() {
  const { state } = useDemoStore();
  const txt = useStrategyText();
  return (id: string) => { const st = state.strategies.find((x) => x.id === id); return st ? txt(st, "name") : id; };
}

export function Panel({ title, actions, children, className, extra }: { title: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; extra?: ReactNode }) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">{title}{extra}</CardTitle>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function MetricTile({ label, value, hint, onClick, tone }: { label: string; value: ReactNode; hint?: ReactNode; onClick?: () => void; tone?: "danger" | "warning" | "success" }) {
  const inner = (
    <>
      <div className="truncate text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-xl font-semibold tabular-nums", tone === "danger" && "text-destructive", tone === "warning" && "text-warning", tone === "success" && "text-success")}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</div>}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} className="min-w-0 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">{inner}</button>
    : <div className="min-w-0 rounded-lg border bg-card p-3">{inner}</div>;
}

export function downloadCsv(name: string, csv: string) {
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
