import { useNavigate } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronRight, Info } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SimMark } from "@/components/common/SimMark";
import { AuditLogList } from "@/components/common/Records";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { blockerStats, intentStats } from "@/lib/kyc";
import type { KycBlocker } from "@/lib/mock/types";
import { BlockerTag, IntentTag, Panel, pct, useStrategyName } from "./ui";

const REC: Record<string, string> = { materials: "ST-KYC-C", address: "ST-KYC-C", rejected: "ST-KYC-D", process: "ST-KYC-B", trust: "ST-KYC-A", stalled: "ST-KYC-F" };

export function Blockers() {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const navigate = useNavigate();
  const stName = useStrategyName();
  const bl = blockerStats(state, today);
  const intents = intentStats(state);
  const totalOpen = intents.reduce((n, x) => n + x.users, 0);
  const fixes = state.audit.filter((a) => a.action === "setKycBlocker");

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning"><Info className="mt-0.5 h-4 w-4 shrink-0" />{tr("k.disclaimer")}</div>
      <Panel title={tr("k.bl.title")} extra={<SimMark />}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>{["blocker", "users", "share", "avgStall", "rate", "guideRate", "recommend", ""].map((k) => <TableHead key={k} className="whitespace-nowrap">{k ? tr(`k.bl.${k}`) : ""}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {bl.map((b) => (
                <TableRow key={b.key} className="cursor-pointer" onClick={() => navigate({ to: "/kyc-agent/pool", search: { blocker: b.key } })}>
                  <TableCell><BlockerTag b={b.key as KycBlocker} /></TableCell>
                  <TableCell className="tabular-nums">{b.users}</TableCell>
                  <TableCell className="tabular-nums">{pct(b.share)}</TableCell>
                  <TableCell className="tabular-nums">{tr("k.days", { n: b.avgStall })}</TableCell>
                  <TableCell className="tabular-nums">{pct(b.rate)}</TableCell>
                  <TableCell className="tabular-nums">{pct(b.guidedRate)} <span className="text-xs text-muted-foreground">({b.guidedPassed}/{b.guided})</span></TableCell>
                  <TableCell className="max-w-56 truncate text-xs">{stName(REC[b.key] ?? "")}</TableCell>
                  <TableCell><ChevronRight className="h-4 w-4 text-muted-foreground" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{tr("k.bl.note")}</p>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={tr("k.intent.title")} extra={<SimMark />}>
          <ul className="space-y-2">
            {intents.map((x) => (
              <li key={x.key}>
                <button type="button" onClick={() => navigate({ to: "/kyc-agent/pool", search: { intent: x.key } })}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-md border p-3 text-left transition-colors hover:border-primary/50">
                  <IntentTag i={x.key} />
                  <span className="min-w-0 text-xs text-muted-foreground">{tr(`in.${x.key}.desc`)}</span>
                  <span className="text-right"><span className="text-lg font-semibold tabular-nums">{x.users}</span><span className="ml-1 text-xs text-muted-foreground">{totalOpen ? pct(x.users / totalOpen) : "—"}</span></span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={tr("k.bl.chart")}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bl.map((b) => ({ name: tr(`kb.${b.key}`), rate: +(b.rate * 100).toFixed(1), guided: +(b.guidedRate * 100).toFixed(1) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" fontSize={11} tickLine={false} />
                <YAxis fontSize={11} unit="%" width={40} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="rate" name={tr("k.bl.rate")} fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="guided" name={tr("k.bl.guideRate")} fill="var(--chart-3)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title={tr("k.bl.fixes")} extra={<span className="text-xs font-normal text-muted-foreground">{tr("k.bl.fixHint")}</span>}>
        <AuditLogList logs={fixes} limit={10} />
      </Panel>
    </div>
  );
}
