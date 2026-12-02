import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { NavPath } from "@/lib/nav";

export function KpiCard({ label, value, hint, icon: Icon, to }: { label: string; value: string; hint?: string; icon: LucideIcon; to: NavPath }) {
  return (
    <Link to={to} className="group block focus-visible:outline-hidden">
      <Card className="h-full p-4 transition-colors group-hover:border-primary/40 group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-accent-foreground"><Icon className="h-4 w-4" /></div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <div className="mt-3 text-xs text-muted-foreground">{label}</div>
        <div className="mt-1 text-2xl font-semibold tracking-tight">{value}</div>
        {hint && <div className="mt-1 text-xs text-success">{hint}</div>}
      </Card>
    </Link>
  );
}
