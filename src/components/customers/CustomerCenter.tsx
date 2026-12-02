import { useNavigate, useSearch } from "@tanstack/react-router";
import { BadgeCheck, Bot, Moon, ShieldAlert, TrendingUp, Users, Wallet } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SimMark } from "@/components/common/SimMark";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { UserList } from "./UserList";
import { LifecyclePanel } from "./LifecyclePanel";
import { TagsPanel } from "./TagsPanel";
import { OpsPanel } from "./OpsPanel";
import { UserDetail } from "./UserDetail";

const TABS = ["list", "lifecycle", "tags", "ops"] as const;

export function CustomerCenter() {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const search = useSearch({ from: "/customers" });
  const navigate = useNavigate({ from: "/customers" });
  const tab = (TABS as readonly string[]).includes(search.tab ?? "") ? search.tab! : "list";
  const cs = state.customers;
  const k = {
    total: cs.length,
    kycPending: cs.filter((u) => u.kycStatus !== "passed").length,
    kycPassed: cs.filter((u) => u.kycStatus === "passed").length,
    deposited: cs.filter((u) => u.firstDepositDone).length,
    traded: cs.filter((u) => u.firstTradeDone).length,
    dormant: cs.filter((u) => u.stage === "dormant").length,
    following: cs.filter((u) => u.agentFollowUp === "following").length,
  };
  const open = (id: string) => navigate({ search: (p) => ({ ...p, u: id }) });
  const goList = (patch: { bucket?: string; tag?: string }) => navigate({ search: () => ({ tab: "list", ...patch }) });

  return (
    <div>
      <PageHeader title={tr("uc.title")} subtitle={tr("uc.subtitle")} badge={<SimMark />} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <StatCard label={tr("uc.k.total")} value={k.total} icon={Users} />
        <StatCard label={tr("uc.k.kycPending")} value={k.kycPending} icon={ShieldAlert} />
        <StatCard label={tr("uc.k.kycPassed")} value={k.kycPassed} icon={BadgeCheck} />
        <StatCard label={tr("uc.k.deposited")} value={k.deposited} icon={Wallet} />
        <StatCard label={tr("uc.k.traded")} value={k.traded} icon={TrendingUp} />
        <StatCard label={tr("uc.k.dormant")} value={k.dormant} icon={Moon} />
        <StatCard label={tr("uc.k.following")} value={k.following} icon={Bot} />
      </div>
      <Tabs value={tab} onValueChange={(v) => navigate({ search: (p) => ({ ...p, tab: v }) })}>
        <TabsList>
          {TABS.map((x) => <TabsTrigger key={x} value={x}>{tr(`uc.tab.${x}`)}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="list" className="mt-4">
          <UserList bucket={search.bucket} tag={search.tag} onOpen={open}
            onClearPreset={() => navigate({ search: ({ bucket: _b, tag: _t, ...p }) => p })} />
        </TabsContent>
        <TabsContent value="lifecycle" className="mt-4"><LifecyclePanel onPick={(b) => goList({ bucket: b })} /></TabsContent>
        <TabsContent value="tags" className="mt-4"><TagsPanel onPick={(t) => goList({ tag: t })} /></TabsContent>
        <TabsContent value="ops" className="mt-4"><OpsPanel onOpen={open} /></TabsContent>
      </Tabs>
      <UserDetail id={search.u} onClose={() => navigate({ search: ({ u: _u, ...p }) => p })} />
    </div>
  );
}
