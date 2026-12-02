import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimMark } from "@/components/common/SimMark";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { kycTrend } from "@/lib/kyc";
import { Panel } from "./ui";

const SERIES = [
  { k: "guided", c: "var(--chart-1)" }, { k: "submitted", c: "var(--chart-2)" }, { k: "passed", c: "var(--chart-3)" }, { k: "incremental", c: "var(--chart-4)" },
] as const;

export function TrendChart() {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [kind, setKind] = useState<"line" | "bar">("line");
  const data = kycTrend(state, today, range);
  const tip = { contentStyle: { fontSize: 12, borderRadius: 8 } };
  return (
    <Panel title={tr("k.trend")} extra={<SimMark kind="estimate" />} actions={
      <>
        <Tabs value={String(range)} onValueChange={(v) => setRange(Number(v) as 7 | 30 | 90)}>
          <TabsList className="h-8">{[7, 30, 90].map((d) => <TabsTrigger key={d} value={String(d)} className="text-xs">{tr("k.range.n", { n: d })}</TabsTrigger>)}</TabsList>
        </Tabs>
        <Tabs value={kind} onValueChange={(v) => setKind(v as "line" | "bar")}>
          <TabsList className="h-8"><TabsTrigger value="line" className="text-xs">{tr("k.chart.line")}</TabsTrigger><TabsTrigger value="bar" className="text-xs">{tr("k.chart.bar")}</TabsTrigger></TabsList>
        </Tabs>
      </>
    }>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {kind === "line" ? (
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" fontSize={11} tickLine={false} />
              <YAxis fontSize={11} tickLine={false} allowDecimals={false} width={32} />
              <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
              {SERIES.map((s) => <Line key={s.k} type="monotone" dataKey={s.k} name={tr(`k.s.${s.k}`)} stroke={s.c} strokeWidth={2} dot={false} />)}
            </LineChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" fontSize={11} tickLine={false} />
              <YAxis fontSize={11} tickLine={false} allowDecimals={false} width={32} />
              <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
              {SERIES.map((s) => <Bar isAnimationActive={false} key={s.k} dataKey={s.k} name={tr(`k.s.${s.k}`)} fill={s.c} radius={[3, 3, 0, 0]} />)}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
