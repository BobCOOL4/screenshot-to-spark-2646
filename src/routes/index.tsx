import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Users, UserX, BadgeCheck, TrendingUp, Wallet, CandlestickChart, Bot, CircleCheck, Hand, AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { useI18n } from "@/lib/i18n";
import type { DictKey } from "@/lib/i18n-dict";
import { useDemoStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "工作台 · Lifecycle Agent" },
      { name: "description", content: "CEX 用户生命周期转化、Agent 运行与增量效果总览（Demo）" },
      { property: "og:title", content: "工作台 · Lifecycle Agent" },
      { property: "og:description", content: "CEX 用户生命周期转化、Agent 运行与增量效果总览（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
type Range = "7" | "30" | "90";

function Dashboard() {
  const { t } = useI18n();
  const { state, metrics: m, dispatch, today } = useDemoStore();
  const [range, setRange] = useState<Range>("30");
  const [chart, setChart] = useState<"line" | "bar">("line");
  const days = Number(range);

  const trend = useMemo(() => {
    const kycByDay = new Map<number, number>();
    for (const c of state.customers) for (const e of c.timeline) {
      if (e.type !== "kyc_pass") continue;
      const d = Math.max(0, Math.floor((today.getTime() - new Date(e.at).getTime()) / 86400000));
      kycByDay.set(d, (kycByDay.get(d) ?? 0) + 1);
    }
    return Array.from({ length: days }, (_, i) => {
      const off = days - 1 - i;
      const date = new Date(today.getTime() - off * 86400000);
      const base = Math.round(6 + 3 * Math.sin(off / 3));
      return {
        date: `${date.getMonth() + 1}/${date.getDate()}`,
        kyc: base + (kycByDay.get(off) ?? 0),
        deposit: Math.round(base * 0.55 + 2 * Math.cos(off / 4)) + 2,
        trade: Math.round(base * 0.35 + Math.sin(off / 5)) + 1,
      };
    });
  }, [state.customers, days, today]);

  const sc = m.stageCounts;
  const kycDone = sc.kyc_passed_no_deposit + sc.deposited_no_trade + sc.active + sc.dormant;
  const funnel = [
    { k: "funnel.registered" as const, v: m.totalUsers },
    { k: "funnel.kyc" as const, v: kycDone },
    { k: "funnel.deposit" as const, v: sc.deposited_no_trade + sc.active + sc.dormant },
    { k: "funnel.trade" as const, v: sc.active + sc.dormant },
  ];
  const lift = m.control.rate ? (m.treatment.rate - m.control.rate) / m.control.rate : 0;
  const recent = [...state.tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  const custById = new Map(state.customers.map((c) => [c.id, c]));
  const issues = state.issues.filter((i) => !i.resolved);
  const money = (n: number) => `${n.toLocaleString()} USDT`;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title={t("dash.title")}
        subtitle={t("dash.subtitle")}
        actions={
          <Select value={range} onValueChange={(v) => setRange(v as Range)}>
            <SelectTrigger className="w-36 bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">{t("dash.range.7")}</SelectItem>
              <SelectItem value="30">{t("dash.range.30")}</SelectItem>
              <SelectItem value="90">{t("dash.range.90")}</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard to="/customers" icon={Users} label={t("kpi.totalUsers")} value={m.totalUsers.toLocaleString()} />
        <KpiCard to="/kyc-agent" icon={UserX} label={t("kpi.pendingKyc")} value={m.pendingKyc.toLocaleString()} />
        <KpiCard to="/kyc-agent" icon={BadgeCheck} label={t("kpi.kycRate")} value={pct(m.kycPassRate)} />
        <KpiCard to="/experiments" icon={TrendingUp} label={t("kpi.kycIncremental")} value={m.kycIncremental.toLocaleString()} hint={t("kpi.attributed")} />
        <KpiCard to="/deposit-agent" icon={Wallet} label={t("kpi.firstDeposit")} value={m.firstDeposit.toLocaleString()} />
        <KpiCard to="/deposit-agent" icon={CandlestickChart} label={t("kpi.firstTrade")} value={m.firstTrade.toLocaleString()} />
        <KpiCard to="/channels" icon={Bot} label={t("kpi.tasks")} value={m.tasks.toLocaleString()} />
        <KpiCard to="/channels" icon={CircleCheck} label={t("kpi.success")} value={pct(m.successRate)} />
        <KpiCard to="/decisions" icon={Hand} label={t("kpi.handoff")} value={pct(m.handoffRate)} />
        <KpiCard to="/experiments" icon={TrendingUp} label={`${t("exp.treatment")} / ${t("exp.control")}`} value={`${(m.treatment.rate * 100).toFixed(0)}% / ${(m.control.rate * 100).toFixed(0)}%`} hint={`${t("exp.lift")} +${pct(lift)}`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base">{t("chart.trend")}</CardTitle>
            <Tabs value={chart} onValueChange={(v) => setChart(v as "line" | "bar")}>
              <TabsList className="h-8">
                <TabsTrigger value="line" className="text-xs">{t("chart.line")}</TabsTrigger>
                <TabsTrigger value="bar" className="text-xs">{t("chart.bar")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              {chart === "line" ? (
                <AreaChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={16} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="kyc" name={t("chart.kyc")} stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.12} strokeWidth={2} isAnimationActive={false} />
                  <Area type="monotone" dataKey="deposit" name={t("chart.deposit")} stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.08} strokeWidth={2} isAnimationActive={false} />
                  <Area type="monotone" dataKey="trade" name={t("chart.trade")} stroke="var(--chart-3)" fill="var(--chart-3)" fillOpacity={0.08} strokeWidth={2} isAnimationActive={false} />
                </AreaChart>
              ) : (
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={16} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="kyc" name={t("chart.kyc")} fill="var(--chart-1)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="deposit" name={t("chart.deposit")} fill="var(--chart-2)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="trade" name={t("chart.trade")} fill="var(--chart-3)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{t("funnel.title")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {funnel.map((f, i) => {
              const prev = funnel[i - 1]?.v;
              return (
                <div key={f.k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{t(f.k)}</span>
                    <span className="font-medium">{f.v.toLocaleString()}{prev ? <span className="ml-2 text-xs text-muted-foreground">{pct(f.v / prev)}</span> : null}</span>
                  </div>
                  <div className="h-7 rounded bg-muted"><div className="h-full rounded bg-primary" style={{ width: `${(f.v / funnel[0]!.v) * 100}%`, opacity: 1 - i * 0.18 }} /></div>
                </div>
              );
            })}
            <div className="mt-4 rounded-lg border bg-muted/50 p-3">
              <div className="text-xs text-muted-foreground">{t("exp.title")}</div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div><div className="text-muted-foreground">{t("exp.treatment")}</div><div className="text-lg font-semibold">{pct(m.treatment.rate)}</div><div className="text-xs text-muted-foreground">{m.treatment.conversions}/{m.treatment.users} {t("exp.users")}</div></div>
                <div><div className="text-muted-foreground">{t("exp.control")}</div><div className="text-lg font-semibold">{pct(m.control.rate)}</div><div className="text-xs text-muted-foreground">{m.control.conversions}/{m.control.users} {t("exp.users")}</div></div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t pt-2 text-sm">
                <Link to="/billing" className="text-muted-foreground hover:text-primary">{t("exp.billing")}</Link>
                <span className="font-semibold">{money(m.billing.performanceFee)}</span>
              </div>
              {m.billing.capApplied && <div className="mt-1 text-xs text-warning">{t("exp.capped")}</div>}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base">{t("tasks.title")}</CardTitle>
            <Button asChild variant="ghost" size="sm"><Link to="/channels">{t("tasks.viewAll")}</Link></Button>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 font-medium">ID</th><th className="font-medium">{t("tasks.user")}</th><th className="font-medium">{t("tasks.agent")}</th>
                  <th className="font-medium">{t("tasks.channel")}</th><th className="font-medium">{t("tasks.status")}</th><th className="text-right font-medium">{t("tasks.action")}</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((task) => {
                  const c = custById.get(task.customerId);
                  const canPass = task.agent === "kyc" && c && (c.stage === "registered_no_kyc" || c.stage === "kyc_rejected");
                  return (
                    <tr key={task.id} className="border-b last:border-0">
                      <td className="py-2.5 font-mono text-xs">{task.id}</td>
                      <td>{task.customerId} <span className="text-xs text-muted-foreground">{c?.maskedName}</span></td>
                      <td>{t(`agent.${task.agent}`)}</td>
                      <td>{t(`ch.${task.channel}`)}</td>
                      <td><StatusBadge status={task.status} /></td>
                      <td className="text-right">
                        {canPass && (
                          <Button size="sm" variant="outline" className="h-7 text-xs"
                            onClick={() => { dispatch({ type: "passKyc", customerId: task.customerId }); toast.success(t("tasks.passed")); }}>
                            {t("tasks.simulatePass")}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{t("issues.title")}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {issues.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t("issues.empty")}</p>}
            {issues.map((i) => (
              <div key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border p-3">
                <div className="flex min-w-0 gap-2">
                  <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", i.severity === "high" ? "text-destructive" : i.severity === "medium" ? "text-warning" : "text-muted-foreground")} />
                  <div className="min-w-0">
                    <div className="text-sm">{t(i.titleKey as DictKey)}</div>
                    <div className="text-xs text-muted-foreground">{t(`sev.${i.severity}`)}</div>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="h-7 shrink-0 text-xs" onClick={() => dispatch({ type: "resolveIssue", id: i.id })}>
                  {t("issues.resolve")}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
