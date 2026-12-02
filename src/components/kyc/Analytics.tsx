import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SimMark } from "@/components/common/SimMark";
import { useI18n } from "@/lib/i18n";
import { experimentStats, useDemoStore } from "@/lib/store";
import { avgPassDays, blockerStats, channelStats, kycCost, kycOverview, kycPool, strategyStats } from "@/lib/kyc";
import { TrendChart } from "./TrendChart";
import { MetricTile, Panel, pct, useStrategyName } from "./ui";

const usd = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDT`;

function RateChart({ data, name }: { data: { name: string; rate: number; guided: number }[]; name: [string, string] }) {
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" fontSize={11} tickLine={false} />
          <YAxis fontSize={11} unit="%" width={40} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar isAnimationActive={false} dataKey="rate" name={name[0]} fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
          <Bar isAnimationActive={false} dataKey="guided" name={name[1]} fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Analytics() {
  const { tr } = useI18n();
  const { state, metrics, today } = useDemoStore();
  const stName = useStrategyName();
  const exp = state.experiments.find((e) => e.id === "EXP-001");
  const ex = exp ? experimentStats(state, exp) : null;
  const o = kycOverview(state, today);
  const pool = kycPool(state);
  const guided = pool.filter((u) => state.tasks.some((t) => t.customerId === u.id && t.agent === "kyc"));
  const guidedRate = guided.length ? guided.filter((u) => u.kycStatus === "passed").length / guided.length : 0;
  const inc = metrics.kycIncremental;
  const cost = kycCost(state, inc, guided.length);
  const r = (x: { rate: number; guidedRate: number }) => ({ rate: +(x.rate * 100).toFixed(1), guided: +(x.guidedRate * 100).toFixed(1) });
  const names: [string, string] = [tr("k.bl.rate"), tr("k.bl.guideRate")];
  const T = ex?.treatment; const C = ex?.control;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-9">
        <MetricTile label={tr("an.overall")} value={pct(metrics.kycPassRate)} />
        <MetricTile label={tr("an.guided")} value={pct(guidedRate)} />
        <MetricTile label={tr("an.t")} value={pct(T?.rate ?? 0)} />
        <MetricTile label={tr("an.c")} value={pct(C?.rate ?? 0)} />
        <MetricTile label={tr("an.inc")} value={inc} tone="success" />
        <MetricTile label={tr("k.kpi.auto")} value={pct(o.autoRate)} />
        <MetricTile label={tr("k.kpi.handoff")} value={pct(o.handoffRate)} tone="warning" />
        <MetricTile label={tr("an.cpi")} value={usd(cost.perIncremental)} />
        <MetricTile label={tr("k.kpi.avgDays")} value={tr("k.days", { n: avgPassDays(pool).toFixed(1) })} />
      </div>

      <TrendChart />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={tr("an.byBlocker")} extra={<SimMark />}><RateChart name={names} data={blockerStats(state, today).map((b) => ({ name: tr(`kb.${b.key}`), ...r(b) }))} /></Panel>
        <Panel title={tr("an.byChannel")} extra={<SimMark />}><RateChart name={names} data={channelStats(state, today).map((b) => ({ name: tr(`ch.${b.key}`), ...r(b) }))} /></Panel>
      </div>

      <Panel title={tr("an.byStrategy")} extra={<SimMark />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>{["strategy", "tasks", "users", "passed", "rate"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`an.col.${k}`)}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{strategyStats(state, today).map((s) => (
              <TableRow key={s.key}><TableCell className="text-sm">{stName(s.key)}</TableCell><TableCell className="tabular-nums">{s.tasks}</TableCell><TableCell className="tabular-nums">{s.users}</TableCell><TableCell className="tabular-nums">{s.passed}</TableCell><TableCell className="tabular-nums">{pct(s.rate)}</TableCell></TableRow>
            ))}</TableBody>
          </Table>
        </div>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={tr("an.exp")} extra={<span className="text-xs font-normal text-muted-foreground">{exp?.id} · {exp?.name}</span>}>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: tr("e.treatment"), rate: +((T?.rate ?? 0) * 100).toFixed(1) }, { name: tr("e.control"), rate: +((C?.rate ?? 0) * 100).toFixed(1) }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} unit="%" width={40} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Bar isAnimationActive={false} dataKey="rate" name={tr("k.bl.rate")} fill="var(--chart-2)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1.5 rounded-md bg-muted/50 p-3 text-sm" data-testid="attribution">
            <div className="font-medium">{tr("an.formula")}</div>
            <div className="text-xs text-muted-foreground">{tr("an.f1")}</div>
            <div className="font-mono text-xs">{T?.conversions ?? 0} − {T?.users ?? 0} × {pct(C?.rate ?? 0, 2)} = {(T ? T.conversions - T.users * (C?.rate ?? 0) : 0).toFixed(1)} → <b>{inc}</b></div>
            <div className="text-xs text-muted-foreground">{tr("an.f2")}</div>
            <div className="font-mono text-xs">{pct(T?.rate ?? 0, 2)} − {pct(C?.rate ?? 0, 2)} = <b>{pct(ex?.absLift ?? 0, 2)}</b></div>
          </div>
        </Panel>
        <Panel title={tr("an.cost")} extra={<SimMark kind="estimate" />}>
          <dl className="grid grid-cols-2 gap-3">
            <MetricTile label={tr("an.base")} value={usd(cost.baseFee)} />
            <MetricTile label={tr("an.perUser")} value={usd(state.billingParams.kycFeePerIncremental)} />
            <MetricTile label={tr("an.raw")} value={usd(cost.rawPerformanceFee)} />
            <MetricTile label={tr("an.perf")} value={usd(cost.performanceFee)} hint={cost.capApplied ? tr("an.capped", { n: state.billingParams.monthlyCap }) : tr("an.cap", { n: state.billingParams.monthlyCap })} />
            <MetricTile label={tr("an.total")} value={usd(cost.total)} />
            <MetricTile label={tr("an.cpi")} value={usd(cost.perIncremental)} hint={tr("an.perGuided", { v: usd(cost.perGuided) })} />
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">{tr("an.costNote")}</p>
        </Panel>
      </div>
    </div>
  );
}
