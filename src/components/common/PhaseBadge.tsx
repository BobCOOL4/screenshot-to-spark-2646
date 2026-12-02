import { cn } from "@/lib/utils";
import type { Phase } from "@/lib/nav";

const styles: Record<Phase, string> = {
  P0: "bg-success/20 text-success",
  P1: "bg-chart-2/25 text-chart-2",
  P2: "bg-warning/20 text-warning",
  Core: "bg-sidebar-accent text-sidebar-foreground",
  Ext: "bg-sidebar-accent text-sidebar-foreground/70",
  Base: "bg-sidebar-accent text-sidebar-foreground/70",
};
const labels: Record<Phase, string> = { P0: "P0", P1: "P1", P2: "P2", Core: "CORE", Ext: "EXT", Base: "BASE" };

export function PhaseBadge({ phase, className }: { phase: Phase; className?: string }) {
  return (
    <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide", styles[phase], className)}>
      {labels[phase]}
    </span>
  );
}
