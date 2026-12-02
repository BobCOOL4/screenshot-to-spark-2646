import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { Customer, TagDef } from "@/lib/mock/types";
import { cn } from "@/lib/utils";

const COLOR: Record<TagDef["color"], string> = {
  blue: "bg-accent text-accent-foreground border-primary/20",
  green: "bg-success-soft text-success border-success/20",
  amber: "bg-warning-soft text-warning border-warning/30",
  red: "bg-danger-soft text-destructive border-destructive/20",
  slate: "bg-muted text-muted-foreground border-border",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
};

export function useTagLabel() {
  const { state } = useDemoStore();
  const { lang } = useI18n();
  return (id: string) => {
    const d = state.tagDefs.find((x) => x.id === id);
    return d ? d[lang] : id;
  };
}

export function TagChip({ id, onRemove, removeLabel }: { id: string; onRemove?: () => void; removeLabel?: string }) {
  const { state } = useDemoStore();
  const { lang } = useI18n();
  const d = state.tagDefs.find((x) => x.id === id);
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium", COLOR[d?.color ?? "slate"])}>
      {d ? d[lang] : id}
      {onRemove && <button type="button" aria-label={removeLabel} onClick={onRemove} className="-mr-0.5 rounded px-0.5 hover:bg-black/10">×</button>}
    </span>
  );
}

export function consentSummary(u: Customer): "all" | "noIm" | "noEmail" | "partial" {
  if (u.consent.email && u.consent.im) return "all";
  if (!u.consent.email && !u.consent.im) return "partial";
  return u.consent.im ? "noEmail" : "noIm";
}

export function MiniSelect({ value, onChange, label, options, className }: {
  value: string; onChange: (v: string) => void; label: string; options: { value: string; label: ReactNode }[]; className?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-9 w-40", className)} aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function Section({ title, actions, children, className }: { title: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
