import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";
const toneCls: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  info: "bg-accent text-accent-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-destructive",
};
// Default tone per enum value; any module can pass tone explicitly.
const AUTO: Record<string, Tone> = {
  running: "info", open: "info", following: "info", pending_review: "info", issued: "info",
  completed: "success", success: "success", passed: "success", connected: "success", valid: "success", matched: "success", confirmed: "success", approved: "success", active: "success", deposited: "success", done: "success", high: "danger",
  paused: "warning", handoff: "warning", waiting_user: "warning", pending: "warning", draft: "warning", medium: "warning", dormant: "warning", expired: "warning",
  failed: "danger", blocked: "danger", rejected: "danger", error: "danger", mismatch: "danger", kyc_rejected: "danger",
};

/** Unified status label: value is translated via `e.<value>` unless a label is given. */
export function StatusTag({ value, label, tone, className }: { value: string; label?: string; tone?: Tone; className?: string }) {
  const { tr } = useI18n();
  return (
    <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", toneCls[tone ?? AUTO[value] ?? "neutral"], className)}>
      {label ?? tr(`e.${value}`)}
    </span>
  );
}
