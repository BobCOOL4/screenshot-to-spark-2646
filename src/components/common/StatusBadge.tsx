import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import type { AgentTask } from "@/lib/mock/types";

const tone: Record<AgentTask["status"], string> = {
  queued: "bg-muted text-muted-foreground",
  running: "bg-accent text-accent-foreground",
  completed: "bg-success-soft text-success",
  blocked: "bg-danger-soft text-destructive",
  cancelled: "bg-muted text-muted-foreground line-through",
  failed: "bg-danger-soft text-destructive",
  handoff: "bg-warning-soft text-warning",
};

export function StatusBadge({ status }: { status: AgentTask["status"] }) {
  const { t } = useI18n();
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", tone[status])}>{t(`st.${status}`)}</span>;
}
