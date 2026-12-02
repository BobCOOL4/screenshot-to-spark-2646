import { useState } from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { SimMark } from "@/components/common/SimMark";
import { useI18n } from "@/lib/i18n";
import { KYC_SUBNAV } from "@/lib/nav";
import { ScenarioDrawer } from "./Scenarios";

export function KycLayout() {
  const { tr } = useI18n();
  const [scen, setScen] = useState(false);
  return (
    <div>
      <PageHeader title={tr("k.title")} subtitle={tr("k.subtitle")} badge={<SimMark />}
        actions={<Button onClick={() => setScen(true)}><Clapperboard className="mr-1.5 h-4 w-4" />{tr("sc.open")}</Button>} />
      <nav className="-mt-2 mb-6 flex gap-1 overflow-x-auto border-b" aria-label={tr("k.title")}>
        {KYC_SUBNAV.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: true, includeSearch: false }}
            className="whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            activeProps={{ className: "border-primary! text-primary! font-medium" }}>
            {tr(n.key)}
          </Link>
        ))}
      </nav>
      <Outlet />
      <ScenarioDrawer open={scen} onOpenChange={setScen} />
    </div>
  );
}
