import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bot, Hand, MessageSquareReply, ShieldOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { fmtTime } from "@/components/common/Records";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { blockerStats, kycBlockerOf, kycOverview } from "@/lib/kyc";
import { KycUserDrawer } from "./KycUserDrawer";
import { TrendChart } from "./TrendChart";
import { BlockerTag, MetricTile, Panel, pct, useStrategyName } from "./ui";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--muted-foreground)"];

export function KycOverview() {
  const { tr } = useI18n();
  const { state, metrics, today } = useDemoStore();
  const navigate = useNavigate();
  const stName = useStrategyName();
  const [open, setOpen] = useState<string>();
  const o = kycOverview(state, today);
  const pool = (search: { status?: string; range?: string }) => navigate({ to: "/kyc-agent/pool", search });
  const bl = blockerStats(state, today);
  const recent = state.tasks.filter((t) => t.agent === "kyc").sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)).slice(0, 8);
  const cust = (id: string) => state.customers.find((c) => c.id === id);

  const reviewSt = new Set(state.strategies.filter((s) => s.needsReview).map((s) => s.id));
  const pending = [
    ...state.tasks.filter((t) => t.agent === "kyc" && t.status === "queued" && reviewSt.has(t.strategyId)).slice(0, 3).map((t) => ({ k: "review", icon: Hand, id: t.customerId, ref: t.id })),
    ...state.conversations.filter((v) => v.agentId === "AG-KYC" && v.status !== "closed" && v.messages.at(-1)?.from === "user").slice(0, 3).map((v) => ({ k: "reply", icon: MessageSquareReply, id: v.customerId, ref: v.id })),
    ...state.tasks.filter((t) => t.agent === "kyc" && t.status === "failed").slice(0, 3).map((t) => ({ k: "failed", icon: XCircle, id: t.customerId, ref: t.id })),
    ...state.tasks.filter((t) => t.agent === "kyc" && t.status === "blocked").slice(0, 3).map((t) => ({ k: "blocked", icon: ShieldOff, id: t.customerId, ref: t.id })),
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <MetricTile label={tr("k.kpi.pending")} value={o.pending} onClick={() => pool({ status: "open" })} />
        <MetricTile label={tr("k.kpi.following")} value={o.following} onClick={() => pool({ status: "active" })} />
        <MetricTile label={tr("k.kpi.todayGuided")} value={o.todayGuided} onClick={() => pool({ range: "1" })} />
        <MetricTile label={tr("k.kpi.passed")} value={metrics.treatment.conversions + metrics.control.conversions} tone="success" onClick={() => pool({ status: "passed" })} />
        <MetricTile label={tr("k.kpi.rate")} value={pct(metrics.kycPassRate)} onClick={() => navigate({ to: "/kyc-agent/analytics" })} />
        <MetricTile label={tr("k.kpi.auto")} value={pct(o.autoRate)} onClick={() => navigate({ to: "/kyc-agent/analytics" })} />
        <MetricTile label={tr("k.kpi.handoff")} value={pct(o.handoffRate)} tone="warning" onClick={() => pool({ status: "human" })} />
        <MetricTile label={tr("k.kpi.avgDays")} value={tr("k.days", { n: o.avgDays.toFixed(1) })} onClick={() => navigate({ to: "/kyc-agent/analytics" })} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2"><TrendChart /></div>
        <Panel title={tr("k.blockerDist")} extra={<SimMark />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bl.map((b) => ({ name: tr(`kb.${b.key}`), users: b.users, key: b.key }))} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" fontSize={11} width={96} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar isAnimationActive={false} dataKey="users" name={tr("k.users")} radius={[0, 3, 3, 0]} cursor="pointer" onClick={(d: { key?: string }) => d.key && navigate({ to: "/kyc-agent/pool", search: { blocker: d.key } })}>
                  {bl.map((b, i) => <Cell key={b.key} fill={COLORS[i] ?? "var(--chart-1)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title={tr("k.agentStatus")} extra={<SimMark />}>
          <div className="grid grid-cols-2 gap-3">
            <MetricTile label={tr("k.ag.running")} value={`${o.agents.running} / ${state.agents.length}`} />
            <MetricTile label={tr("k.ag.today")} value={o.agents.today} />
            <MetricTile label={tr("k.ag.completed")} value={o.agents.completed} tone="success" />
            <MetricTile label={tr("k.ag.blocked")} value={o.agents.blocked} tone="danger" onClick={() => pool({ status: "blocked" })} />
            <MetricTile label={tr("k.ag.failed")} value={o.agents.failed} tone="danger" />
            <MetricTile label={tr("k.ag.handoff")} value={o.agents.handoff} tone="warning" onClick={() => pool({ status: "human" })} />
          </div>
        </Panel>
        <Panel title={tr("k.recent")} className="xl:col-span-2">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>{["task", "user", "blocker", "strategy", "channel", "status", "created", "actions"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`k.col.${k}`)}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {recent.map((t) => { const u = cust(t.customerId); return (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.id}</TableCell>
                    <TableCell className="font-mono text-xs">{t.customerId}</TableCell>
                    <TableCell>{u ? <BlockerTag b={kycBlockerOf(u, today)} /> : "—"}</TableCell>
                    <TableCell className="max-w-40 truncate text-xs">{stName(t.strategyId)}</TableCell>
                    <TableCell className="text-xs">{tr(`ch.${t.channel}`)}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{fmtTime(t.createdAt)}</TableCell>
                    <TableCell><Button size="sm" variant="ghost" className="h-7" onClick={() => setOpen(t.customerId)}>{tr("common.details")}</Button></TableCell>
                  </TableRow>
                ); })}
              </TableBody>
            </Table>
          </div>
        </Panel>
      </div>

      <Panel title={tr("k.pendingItems")} extra={<span className="text-xs font-normal text-muted-foreground">{pending.length}</span>}>
        {pending.length === 0 ? <EmptyState title={tr("k.pi.none")} /> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {pending.map((p) => (
              <li key={`${p.k}-${p.ref}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border p-2.5">
                <p.icon className={p.k === "reply" ? "h-4 w-4 text-primary" : p.k === "review" ? "h-4 w-4 text-warning" : "h-4 w-4 text-destructive"} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{tr(`k.pi.${p.k}`)}</div>
                  <div className="truncate text-xs text-muted-foreground"><span className="font-mono">{p.ref}</span> · {p.id}</div>
                </div>
                <Button size="sm" variant="outline" className="h-7" onClick={() => p.k === "reply" ? navigate({ to: "/kyc-agent/conversations", search: { c: p.ref } }) : setOpen(p.id)}>{tr("k.open")}</Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Bot className="h-3.5 w-3.5" />{tr("k.dataNote")}</div>
      <KycUserDrawer id={open} onClose={() => setOpen(undefined)} />
    </div>
  );
}
