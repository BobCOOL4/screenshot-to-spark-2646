import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Download, Pause, Play, Search, Send, UserCog, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusTag } from "@/components/common/StatusTag";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { MiniSelect } from "@/components/customers/shared";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { OWNERS } from "@/lib/mock/seed";
import { daysSince, priority, valueTier } from "@/lib/customers";
import {
  flowNode, intentOf, KYC_BLOCKERS, kycBlockerOf, kycPool, kycStrategyFor, lastInteraction, latestKycTask, POOL_STATUSES, poolStatus, stalledDays, toCsv,
} from "@/lib/kyc";
import { KycUserDrawer } from "./KycUserDrawer";
import { ALL, BlockerTag, downloadCsv, MetricTile, PoolTag, useStrategyName } from "./ui";

const KYC = ["not_submitted", "pending_review", "rejected", "passed"];
const SORTS = ["reg_desc", "reg_asc", "last_desc", "priority", "stall_desc"] as const;
const PAGE = 12;
const FOLLOW = ["following", "waiting_reply", "waiting_materials"];

export function TaskPool({ preset }: { preset: { status?: string | undefined; blocker?: string | undefined; intent?: string | undefined; range?: string | undefined } }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const navigate = useNavigate({ from: "/kyc-agent/pool" });
  const stName = useStrategyName();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<(typeof SORTS)[number]>("reg_desc");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [owner, setOwner] = useState("");
  const [open, setOpen] = useState<string>();

  const fv = (k: string) => f[k] ?? ALL;
  const setFilter = (k: string, v: string) => { setF((p) => ({ ...p, [k]: v })); setPage(1); };
  const status = preset.status ?? (fv("status") === ALL ? undefined : fv("status"));
  const blocker = preset.blocker ?? (fv("blocker") === ALL ? undefined : fv("blocker"));
  const hasPreset = !!(preset.status || preset.blocker || preset.intent || preset.range);

  const all = useMemo(() => kycPool(state).map((u) => {
    const t = latestKycTask(state, u.id);
    return { u, t, ps: poolStatus(state, u), b: kycBlockerOf(u, today), st: t?.strategyId ?? kycStrategyFor(u, today), last: lastInteraction(state, u), pri: priority(state, u), tier: valueTier(u) };
  }), [state, today]);

  const counts = Object.fromEntries(POOL_STATUSES.map((k) => [k, all.filter((r) => r.ps === k).length]));

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    const range = preset.range ?? (fv("range") === ALL ? undefined : fv("range"));
    const list = all.filter(({ u, t, ps, b, st, tier }) =>
      (!n || u.id.toLowerCase().includes(n)) &&
      (!status || (status === "open" ? u.kycStatus !== "passed" : status === "active" ? FOLLOW.includes(ps) : ps === status)) &&
      (!blocker || (u.kycStatus !== "passed" && b === blocker)) &&
      (!preset.intent || (u.kycStatus !== "passed" && intentOf(u) === preset.intent)) &&
      (fv("kyc") === ALL || u.kycStatus === fv("kyc")) &&
      (fv("tier") === ALL || tier === fv("tier")) &&
      (fv("strategy") === ALL || st === fv("strategy")) &&
      (!range || (range === "1" ? !!t && daysSince(t.createdAt, today) < 1 : daysSince(u.registeredAt, today) <= Number(range))));
    const P = { P1: 0, P2: 1, P3: 2 };
    return [...list].sort((a, b) => {
      switch (sort) {
        case "reg_asc": return a.u.registeredAt.localeCompare(b.u.registeredAt);
        case "last_desc": return (b.last ?? "").localeCompare(a.last ?? "");
        case "priority": return P[a.pri] - P[b.pri] || b.u.registeredAt.localeCompare(a.u.registeredAt);
        case "stall_desc": return stalledDays(b.u, today) - stalledDays(a.u, today);
        default: return b.u.registeredAt.localeCompare(a.u.registeredAt);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, q, f, sort, status, blocker, preset.intent, preset.range, today]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const slice = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const ids = [...sel];
  const selTasks = all.filter((r) => sel.has(r.u.id)).flatMap((r) => state.tasks.filter((t) => t.customerId === r.u.id && t.agent === "kyc" && (t.status === "queued" || t.status === "running")).map((t) => t.id));
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const pageAll = slice.length > 0 && slice.every((r) => sel.has(r.u.id));

  const exportCsv = () => {
    const head = ["task_id", "user_id", "registered", "kyc_status", "flow_node", "blocker", "value_tier", "pool_status", "last_interaction", "strategy", "channel", "priority", "demo"];
    downloadCsv("kyc-task-pool-demo.csv", toCsv([head, ...rows.map((r) => [r.t?.id ?? "", r.u.id, r.u.registeredAt.slice(0, 10), r.u.kycStatus, flowNode(r.u), r.u.kycStatus === "passed" ? "" : r.b, r.tier, r.ps, r.last ?? "", r.st, r.t?.channel ?? "", r.pri, "DEMO"])]));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {POOL_STATUSES.map((k) => (
          <MetricTile key={k} label={tr(`ps.${k}`)} value={counts[k] ?? 0} onClick={() => { navigate({ search: { status: k } }); setPage(1); }} />
        ))}
      </div>

      {hasPreset && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-accent px-3 py-2 text-sm">
          <span className="text-accent-foreground">{tr("k.presetFilter")}:</span>
          {preset.status && <StatusTag value="info" tone="info" label={tr(`ps.${preset.status}`)} />}
          {preset.blocker && <StatusTag value="info" tone="info" label={tr(`kb.${preset.blocker}`)} />}
          {preset.intent && <StatusTag value="info" tone="info" label={tr(`in.${preset.intent}`)} />}
          {preset.range && <StatusTag value="info" tone="info" label={tr("k.range.today")} />}
          <Button size="sm" variant="ghost" className="ml-auto h-7" onClick={() => navigate({ search: {} })}><X className="mr-1 h-3.5 w-3.5" />{tr("k.clear")}</Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("k.search")} aria-label={tr("k.search")} className="h-9 pl-8" />
        </div>
        <MiniSelect label={tr("k.f.kyc")} value={fv("kyc")} onChange={(v) => setFilter("kyc", v)} options={[{ value: ALL, label: `${tr("k.f.kyc")}: ${tr("common.all")}` }, ...KYC.map((k) => ({ value: k, label: tr(`e.${k}`) }))]} />
        {!preset.blocker && <MiniSelect label={tr("k.f.blocker")} value={fv("blocker")} onChange={(v) => setFilter("blocker", v)} options={[{ value: ALL, label: `${tr("k.f.blocker")}: ${tr("common.all")}` }, ...KYC_BLOCKERS.map((k) => ({ value: k, label: tr(`kb.${k}`) }))]} />}
        {!preset.status && <MiniSelect label={tr("k.f.status")} value={fv("status")} onChange={(v) => setFilter("status", v)} options={[{ value: ALL, label: `${tr("k.f.status")}: ${tr("common.all")}` }, ...POOL_STATUSES.map((k) => ({ value: k, label: tr(`ps.${k}`) }))]} />}
        <MiniSelect label={tr("k.f.value")} value={fv("tier")} onChange={(v) => setFilter("tier", v)} options={[{ value: ALL, label: `${tr("k.f.value")}: ${tr("common.all")}` }, ...["high", "medium", "low"].map((k) => ({ value: k, label: tr(`e.${k}`) }))]} />
        <MiniSelect className="h-9 w-48" label={tr("k.f.strategy")} value={fv("strategy")} onChange={(v) => setFilter("strategy", v)} options={[{ value: ALL, label: `${tr("k.f.strategy")}: ${tr("common.all")}` }, ...state.strategies.filter((s) => s.agentId === "AG-KYC").map((s) => ({ value: s.id, label: stName(s.id) }))]} />
        {!preset.range && <MiniSelect label={tr("k.f.range")} value={fv("range")} onChange={(v) => setFilter("range", v)} options={[{ value: ALL, label: `${tr("k.f.range")}: ${tr("common.all")}` }, ...["7", "30", "90"].map((k) => ({ value: k, label: tr("k.range.reg", { n: k }) }))]} />}
        <MiniSelect label={tr("uc.sort")} value={sort} onChange={(v) => setSort(v as (typeof SORTS)[number])} options={SORTS.map((k) => ({ value: k, label: tr(`k.sort.${k}`) }))} />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2">
        <span className="text-sm text-muted-foreground">{tr("k.sel", { n: sel.size })}</span>
        <MiniSelect className="h-8 w-32" label={tr("k.b.owner")} value={owner || ALL} onChange={(v) => setOwner(v === ALL ? "" : v)} options={[{ value: ALL, label: tr("k.b.owner") }, ...OWNERS.map((o) => ({ value: o, label: o }))]} />
        <Button size="sm" variant="outline" className="h-8" disabled={!sel.size || !owner} onClick={() => sim({ type: "assignOwner", customerIds: ids, owner })}><UserCog className="mr-1 h-3.5 w-3.5" />{tr("k.b.assign")}</Button>
        <Button size="sm" className="h-8" disabled={!sel.size} onClick={() => sim({ type: "kycGuide", customerIds: ids, channel: "in_app" })}><Send className="mr-1 h-3.5 w-3.5" />{tr("k.b.guide")}</Button>
        <Button size="sm" variant="outline" className="h-8" disabled={!selTasks.length} onClick={() => sim({ type: "pauseTasks", taskIds: selTasks, paused: true })}><Pause className="mr-1 h-3.5 w-3.5" />{tr("k.b.pause")}</Button>
        <Button size="sm" variant="outline" className="h-8" disabled={!selTasks.length} onClick={() => sim({ type: "pauseTasks", taskIds: selTasks, paused: false })}><Play className="mr-1 h-3.5 w-3.5" />{tr("k.b.resume")}</Button>
        {sel.size > 0 && <Button size="sm" variant="ghost" className="h-8" onClick={() => setSel(new Set())}>{tr("k.b.clearSel")}</Button>}
        <Button size="sm" variant="outline" className="ml-auto h-8" onClick={exportCsv}><Download className="mr-1 h-3.5 w-3.5" />{tr("k.export")}</Button>
        <SimMark />
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"><Checkbox aria-label={tr("k.b.selPage")} checked={pageAll} onCheckedChange={(v) => setSel((p) => { const n = new Set(p); slice.forEach((r) => (v ? n.add(r.u.id) : n.delete(r.u.id))); return n; })} /></TableHead>
              {["task", "user", "reg", "kyc", "node", "blocker", "value", "follow", "last", "strategy", "channel", "priority", "actions"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`k.col.${k}`)}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.length === 0 ? <TableRow><TableCell colSpan={14}><EmptyState /></TableCell></TableRow> : slice.map((r) => (
              <TableRow key={r.u.id} className="cursor-pointer" onClick={() => setOpen(r.u.id)}>
                <TableCell onClick={(e) => e.stopPropagation()}><Checkbox aria-label={r.u.id} checked={sel.has(r.u.id)} onCheckedChange={() => toggle(r.u.id)} /></TableCell>
                <TableCell className="font-mono text-xs">{r.t?.id ?? "—"}</TableCell>
                <TableCell className="font-mono text-xs">{r.u.id}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{r.u.registeredAt.slice(0, 10)}</TableCell>
                <TableCell><StatusTag value={r.u.kycStatus} /></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{tr(`node.${flowNode(r.u)}`)}</TableCell>
                <TableCell>{r.u.kycStatus === "passed" ? "—" : <BlockerTag b={r.b} manual={r.u.kycBlockerManual} />}</TableCell>
                <TableCell className="text-xs">{tr(`e.${r.tier}`)}</TableCell>
                <TableCell><div className="flex gap-1"><PoolTag s={r.ps} />{r.t?.paused && <StatusTag value="paused" label={tr("k.paused")} />}</div></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{r.last ? fmtTime(r.last) : "—"}</TableCell>
                <TableCell className="max-w-40 truncate text-xs">{stName(r.st)}</TableCell>
                <TableCell className="text-xs">{r.t ? tr(`ch.${r.t.channel}`) : "—"}</TableCell>
                <TableCell><StatusTag value={r.pri === "P1" ? "high" : r.pri === "P2" ? "medium" : "low"} label={r.pri} /></TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7" onClick={() => setOpen(r.u.id)}>{tr("common.details")}</Button>
                    {r.u.kycStatus !== "passed" && r.ps !== "human" && <Button size="sm" variant="ghost" className="h-7" onClick={() => sim({ type: "kycGuide", customerIds: [r.u.id], channel: "in_app" })}>{tr("k.a.guideShort")}</Button>}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{tr("common.pageOf", { p: cur, n: pages, t: rows.length })}</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" className="h-7" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>{tr("common.prev")}</Button>
          <Button size="sm" variant="outline" className="h-7" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>{tr("common.next")}</Button>
        </div>
      </div>
      <KycUserDrawer id={open} onClose={() => setOpen(undefined)} />
    </div>
  );
}
