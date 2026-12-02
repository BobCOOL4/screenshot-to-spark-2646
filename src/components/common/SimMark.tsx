import { FlaskConical } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type SimKind = "data" | "result" | "estimate" | "pending" | "channel" | "decision";

/** Marks simulated content so Demo numbers are never mistaken for real ones. */
export function SimMark({ kind = "data", className }: { kind?: SimKind; className?: string }) {
  const { tr } = useI18n();
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border border-warning/40 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning", className)}>
      <FlaskConical className="h-3 w-3" /> {tr(`mark.${kind}`)}
    </span>
  );
}
