import { useState } from "react";
import { Bot, Check, Hand, Pause, Play, Send, ShieldCheck, Upload, XCircle } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/common/StatusBadge";
import { StatusTag } from "@/components/common/StatusTag";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { Field, Timeline, fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { MiniSelect, Section } from "@/components/customers/shared";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { Channel, Customer, KycBlocker } from "@/lib/mock/types";
import { valueTier } from "@/lib/customers";
import {
  flowNode, intentOf, KYC_BLOCKERS, kycBlockerOf, kycConvsOf, kycStrategyFor, kycTasksOf, poolStatus, stalledDays,
} from "@/lib/kyc";
import { ChatLog } from "./Chat";
import { BlockerTag, IntentTag, PoolTag, useStrategyName, useStrategyText } from "./ui";

export function KycUserDrawer({ id, onClose }: { id?: string | undefined; onClose: () => void }) {
  const { state } = useDemoStore();
  const u = id ? state.customers.find((x) => x.id === id) : undefined;
  return (
    <Sheet open={!!u} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">{u && <Body u={u} />}</SheetContent>
    </Sheet>
  );
}

const NODES = ["not_started", "entered", "submitted", "passed"] as const;

function Body({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const stName = useStrategyName();
  const stText = useStrategyText();
  const [ch, setCh] = useState<Channel>("in_app");
  const tasks = kycTasksOf(state, u.id);
  const convs = kycConvsOf(state, u.id);
  const latest = tasks[0];
  const open = u.kycStatus !== "passed";
  const b = kycBlockerOf(u, today);
  const node = flowNode(u);
  const st = state.strategies.find((x) => x.id === (latest?.strategyId ?? kycStrategyFor(u, today)));
  const nodeIdx = node === "rejected" ? 2 : NODES.indexOf(node);
  const openTasks = tasks.filter((t) => t.status === "queued" || t.status === "running");

  return (
    <div className="space-y-5 p-1">
      <SheetHeader className="px-0">
        <SheetTitle className="flex flex-wrap items-center gap-2"><span className="font-mono">{u.id}</span> · {u.maskedName} <PoolTag s={poolStatus(state, u)} /> <SimMark /></SheetTitle>
        <SheetDescription>{tr("k.d.desc")}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-3">
        {open && !u.kycIdentifiedAt && <Button size="sm" variant="outline" onClick={() => sim({ type: "kycIdentify", customerIds: [u.id] })}><Bot className="mr-1 h-3.5 w-3.5" />{tr("k.a.identify")}</Button>}
        {open && (
          <>
            <MiniSelect className="h-8 w-32" label={tr("k.col.channel")} value={ch} onChange={(v) => setCh(v as Channel)} options={(["in_app", "email", "im"] as const).map((c) => ({ value: c, label: tr(`ch.${c}`) }))} />
            <Button size="sm" onClick={() => sim({ type: "kycGuide", customerIds: [u.id], channel: ch })}><Send className="mr-1 h-3.5 w-3.5" />{tr("k.a.guide")}</Button>
          </>
        )}
        {u.stage === "registered_no_kyc" && u.kycStatus === "not_submitted" && <Button size="sm" variant="outline" onClick={() => sim({ type: "submitKyc", customerId: u.id })}><Upload className="mr-1 h-3.5 w-3.5" />{tr("k.a.submit")}</Button>}
        {u.stage === "kyc_rejected" && u.kycStatus === "rejected" && <Button size="sm" variant="outline" onClick={() => sim({ type: "resubmitKyc", customerId: u.id })}><Upload className="mr-1 h-3.5 w-3.5" />{tr("k.a.resubmit")}</Button>}
        {u.stage === "registered_no_kyc" && u.kycStatus === "pending_review" && <Button size="sm" variant="outline" onClick={() => sim({ type: "rejectKyc", customerId: u.id })}><XCircle className="mr-1 h-3.5 w-3.5" />{tr("k.a.reject")}</Button>}
        {open && u.kycStatus === "pending_review" && <Button size="sm" variant="outline" onClick={() => sim({ type: "passKyc", customerId: u.id })}><Check className="mr-1 h-3.5 w-3.5" />{tr("k.a.pass")}</Button>}
        {open && u.ops.status !== "taken" && u.ops.status !== "pending" && <Button size="sm" variant="outline" onClick={() => sim({ type: "kycHandoff", customerId: u.id })}><Hand className="mr-1 h-3.5 w-3.5" />{tr("k.a.handoff")}</Button>}
        {u.ops.status === "pending" && <Button size="sm" variant="outline" onClick={() => sim({ type: "takeOver", customerId: u.id })}><Hand className="mr-1 h-3.5 w-3.5" />{tr("act.takeOver")}</Button>}
        {u.ops.status === "taken" && <Button size="sm" variant="outline" onClick={() => sim({ type: "markHandled", customerId: u.id })}><ShieldCheck className="mr-1 h-3.5 w-3.5" />{tr("act.markHandled")}</Button>}
        {openTasks.some((t) => !t.paused) && <Button size="sm" variant="ghost" onClick={() => sim({ type: "pauseTasks", taskIds: openTasks.map((t) => t.id), paused: true })}><Pause className="mr-1 h-3.5 w-3.5" />{tr("k.b.pause")}</Button>}
        {openTasks.some((t) => t.paused) && <Button size="sm" variant="ghost" onClick={() => sim({ type: "pauseTasks", taskIds: openTasks.map((t) => t.id), paused: false })}><Play className="mr-1 h-3.5 w-3.5" />{tr("k.b.resume")}</Button>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title={tr("k.d.basic")}>
          <dl>
            <Field label={tr("uc.col.reg")}>{fmtTime(u.registeredAt)}</Field>
            <Field label={tr("uc.col.region")}>{u.region}</Field>
            <Field label={tr("k.col.value")}>{tr(`e.${valueTier(u)}`)} · {u.level}</Field>
            <Field label={tr("uc.col.group")}><StatusTag value={u.experimentGroup} /></Field>
            <Field label={tr("uc.col.consent")}>{(["in_app", "email", "im"] as const).map((c) => <StatusTag key={c} className="mr-1" value={u.consent[c] ? "valid" : "expired"} label={tr(`ch.${c}`)} />)}</Field>
            <Field label={tr("uc.col.owner")}>{u.owner} · {tr(`e.${u.ops.status}`)}</Field>
          </dl>
        </Section>
        <Section title={tr("k.d.progress")}>
          <ol className="mb-3 grid grid-cols-4 gap-1">
            {NODES.map((n, i) => (
              <li key={n} className="min-w-0 text-center">
                <div className={`mx-auto h-1.5 rounded-full ${i <= nodeIdx ? (node === "rejected" && i === 2 ? "bg-destructive" : "bg-primary") : "bg-muted"}`} />
                <div className="mt-1 truncate text-[11px] text-muted-foreground">{tr(`node.${node === "rejected" && i === 2 ? "rejected" : n}`)}</div>
              </li>
            ))}
          </ol>
          <dl>
            <Field label={tr("f.kyc")}><StatusTag value={u.kycStatus} /></Field>
            {u.kycRejectReason && <Field label={tr("f.rejectReason")}>{tr(`e.${u.kycRejectReason}`)}</Field>}
            <Field label={tr("k.col.node")}>{tr(`node.${node}`)}</Field>
            <Field label={tr("k.d.identified")}>{u.kycIdentifiedAt ? fmtTime(u.kycIdentifiedAt) : tr("ps.to_identify")}</Field>
          </dl>
        </Section>
        <Section title={tr("k.d.analysis")}>
          <dl>
            <Field label={tr("k.col.blocker")}>{open || u.kycBlocker ? <BlockerTag b={b} manual={u.kycBlockerManual} /> : "—"}</Field>
            <Field label={tr("k.d.intent")}><IntentTag i={intentOf(u)} /></Field>
            <Field label={tr("k.d.stall")}>{tr("k.days", { n: stalledDays(u, today) })}</Field>
          </dl>
          {open && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">{tr("k.a.fixBlocker")}</span>
              <MiniSelect className="h-8 w-44" label={tr("k.a.fixBlocker")} value={b} onChange={(v) => sim({ type: "setKycBlocker", customerId: u.id, blocker: v as KycBlocker })}
                options={KYC_BLOCKERS.map((x) => ({ value: x, label: tr(`kb.${x}`) }))} />
            </div>
          )}
          <p className="mt-3 text-[11px] text-muted-foreground">{tr("k.disclaimer")}</p>
        </Section>
        <Section title={tr("k.d.strategy")}>
          <dl>
            <Field label={tr("k.st.name")}>{stText(st, "name")}</Field>
            <Field label={tr("k.st.audience")}>{stText(st, "audience")}</Field>
            <Field label={tr("k.st.trigger")}>{stText(st, "trigger")}</Field>
            <Field label={tr("k.st.content")}>{stText(st, "content")}</Field>
            <Field label={tr("k.st.freq")}>{st?.frequencyLimit ?? "—"} · {tr("k.st.maxN", { n: st?.maxTouches ?? "—" })}</Field>
          </dl>
        </Section>
      </div>

      <Section title={`${tr("k.d.exec")} (${tasks.length})`}>
        {tasks.length === 0 ? <EmptyState title={tr("k.d.noTask")} /> : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>{["task", "strategy", "channel", "status", "created"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`k.col.${k}`)}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.id}</TableCell>
                    <TableCell className="max-w-48 truncate text-xs">{stName(t.strategyId)}</TableCell>
                    <TableCell className="text-xs">{tr(`ch.${t.channel}`)}</TableCell>
                    <TableCell><div className="flex gap-1"><StatusBadge status={t.status} />{t.paused && <StatusTag value="paused" label={tr("k.paused")} />}</div></TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{fmtTime(t.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>

      <Section title={`${tr("k.d.conv")} (${convs.length})`}>
        {convs.length === 0 ? <EmptyState /> : (
          <div className="space-y-4">
            {convs.slice(0, 3).map((v) => (
              <div key={v.id} className="rounded-md border p-3">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs"><span className="font-mono">{v.id}</span><span className="text-muted-foreground">{tr(`ch.${v.channel}`)}</span><StatusTag value={v.status} /></div>
                <ChatLog conv={v} />
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title={tr("k.d.timeline")}><Timeline events={u.timeline.slice(-20)} /></Section>
    </div>
  );
}
