import { useMemo, useState } from "react";
import { Bot, MessageSquare, Plus, ShieldOff, UserCheck } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusTag } from "@/components/common/StatusTag";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { ConversationView, Field, TaskDetail, fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import type { EngineAction } from "@/lib/engine";
import { useI18n } from "@/lib/i18n";
import { experimentStats, useDemoStore } from "@/lib/store";
import { OWNERS } from "@/lib/mock/seed";
import type { AgentKind, Channel, ConsentChannel, Customer } from "@/lib/mock/types";
import {
  activityLevel, autoTags, consentSince, daysSince, EVENT_KINDS, eventKind, eventSource, latestIntent, priority, valueScore, valueTier,
} from "@/lib/customers";
import { MiniSelect, Section, TagChip } from "./shared";

const ALL = "__all";

function agentFor(u: Customer): AgentKind {
  return u.stage === "dormant" ? "reactivation" : u.stage === "kyc_passed_no_deposit" || u.stage === "deposited_no_trade" ? "deposit" : "kyc";
}

export function UserDetail({ id, onClose }: { id?: string | undefined; onClose: () => void }) {
  const { state } = useDemoStore();
  const u = id ? state.customers.find((x) => x.id === id) : undefined;
  return (
    <Sheet open={!!u} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-4xl">{u && <Body u={u} />}</SheetContent>
    </Sheet>
  );
}

function Body({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const sim = useSimulate();
  const [taskId, setTaskId] = useState<string | null>(null);
  const tier = valueTier(u);
  const pri = priority(state, u);

  const lifecycleActs: { a: EngineAction; show: boolean }[] = [
    { a: { type: "submitKyc", customerId: u.id }, show: u.stage === "registered_no_kyc" && u.kycStatus === "not_submitted" },
    { a: { type: "rejectKyc", customerId: u.id }, show: u.stage === "registered_no_kyc" },
    { a: { type: "resubmitKyc", customerId: u.id }, show: u.stage === "kyc_rejected" && u.kycStatus === "rejected" },
    { a: { type: "passKyc", customerId: u.id }, show: u.stage === "registered_no_kyc" || u.stage === "kyc_rejected" },
    { a: { type: "deposit", customerId: u.id }, show: u.stage === "kyc_passed_no_deposit" },
    { a: { type: "firstTrade", customerId: u.id }, show: u.stage === "deposited_no_trade" },
    { a: { type: "goDormant", customerId: u.id }, show: u.stage === "active" || u.stage === "deposited_no_trade" },
    { a: { type: "reactivate", customerId: u.id }, show: u.stage === "dormant" },
  ];

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle className="flex flex-wrap items-center gap-2">
          {u.maskedName} <span className="font-mono text-sm font-normal text-muted-foreground">{u.id}</span>
          <StatusTag value={u.stage} />
          <StatusTag value={u.kycStatus} label={`KYC · ${tr(`e.${u.kycStatus}`)}`} />
          <StatusTag value={tier} label={`${tr("uc.d.tier")} · ${tr(`e.${tier}`)}`} />
          <StatusTag value={pri} tone={pri === "P1" ? "danger" : pri === "P2" ? "warning" : "neutral"} />
          <SimMark />
        </SheetTitle>
        <SheetDescription>{tr("uc.d.privacy")}</SheetDescription>
        <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="lifecycle-actions">
          <span className="text-xs text-muted-foreground">{tr("uc.d.actions")}:</span>
          {lifecycleActs.filter((x) => x.show).map(({ a }) => (
            <Button key={a.type} size="sm" variant={a.type === "rejectKyc" || a.type === "goDormant" ? "outline" : "default"} className="h-7" onClick={() => sim(a)}>{tr(`act.${a.type}`)}</Button>
          ))}
        </div>
      </SheetHeader>
      <div className="px-4 pb-6">
        <Tabs defaultValue="overview">
          <TabsList className="flex h-auto flex-wrap justify-start">
            {["overview", "timeline", "agent", "exp", "consent", "ops"].map((k) => <TabsTrigger key={k} value={k}>{tr(`uc.d.tab.${k}`)}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="overview" className="mt-4"><Overview u={u} /></TabsContent>
          <TabsContent value="timeline" className="mt-4"><UserTimeline u={u} onTask={setTaskId} /></TabsContent>
          <TabsContent value="agent" className="mt-4"><AgentFollow u={u} onTask={setTaskId} /></TabsContent>
          <TabsContent value="exp" className="mt-4"><ExperimentInfo u={u} /></TabsContent>
          <TabsContent value="consent" className="mt-4"><ConsentInfo u={u} /></TabsContent>
          <TabsContent value="ops" className="mt-4"><OpsInfo u={u} /></TabsContent>
        </Tabs>
      </div>
      <TaskDialog id={taskId} onClose={() => setTaskId(null)} />
    </>
  );
}

function Overview({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const [add, setAdd] = useState(ALL);
  const auto = autoTags(u, today);
  const manual = state.tagDefs.filter((d) => !d.auto && !u.tags.includes(d.id));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title={tr("uc.d.basic")}>
        <dl>
          <Field label={tr("uc.col.id")}><span className="font-mono">{u.id}</span></Field>
          <Field label={tr("uc.col.nick")}>{u.maskedName}</Field>
          <Field label={tr("uc.col.reg")}>{fmtTime(u.registeredAt)}</Field>
          <Field label={tr("uc.col.region")}>{u.region}</Field>
          <Field label={tr("uc.d.level")}>{u.level}</Field>
          <Field label={tr("uc.col.stage")}><StatusTag value={u.stage} /></Field>
          <Field label={tr("uc.d.tags")}>
            <div className="flex flex-wrap gap-1">
              {auto.map((t) => <TagChip key={t} id={t} />)}
              {u.tags.map((t) => <TagChip key={t} id={t} removeLabel={tr("uc.d.removeTag", { t })} onRemove={() => sim({ type: "removeTag", customerIds: [u.id], tagId: t })} />)}
            </div>
            <div className="mt-2 flex gap-2">
              <MiniSelect label={tr("uc.d.addTag")} value={add} onChange={setAdd} className="h-8 w-40" options={[{ value: ALL, label: tr("uc.d.addTag") }, ...manual.map((d) => ({ value: d.id, label: d.zh === d.en ? d.zh : `${d.zh} / ${d.en}` }))]} />
              <Button size="sm" variant="outline" className="h-8" disabled={add === ALL} onClick={() => { sim({ type: "addTag", customerIds: [u.id], tagId: add }); setAdd(ALL); }}><Plus className="h-3.5 w-3.5" />{tr("uc.d.addTag")}</Button>
            </div>
          </Field>
        </dl>
      </Section>
      <Section title={tr("uc.d.account")}>
        <dl>
          <Field label={tr("uc.col.kyc")}><StatusTag value={u.kycStatus} /></Field>
          <Field label={tr("uc.f.kycReason")}>{u.kycRejectReason ? <StatusTag value={u.kycRejectReason} tone="danger" /> : "—"}</Field>
          <Field label={tr("uc.d.blocker")}>{u.blocker && u.kycStatus !== "passed" ? tr(`e.${u.blocker}`) : "—"}</Field>
          <Field label={tr("uc.col.deposit")}><StatusTag value={u.depositStatus} /></Field>
          <Field label={tr("uc.d.firstDeposit")}><StatusTag value={u.firstDepositDone ? "done" : "none"} /></Field>
          <Field label={tr("uc.col.trade")}><StatusTag value={u.firstTradeDone ? "done" : "none"} /></Field>
          <Field label={tr("uc.d.lastLogin")}>{fmtTime(u.lastLoginAt)}</Field>
          <Field label={tr("uc.d.lastTrade")}>{u.lastTradeAt ? fmtTime(u.lastTradeAt) : "—"}</Field>
          <Field label={tr("uc.d.tradeCount")}>{u.tradeCount}</Field>
        </dl>
      </Section>
      <Section title={<span className="flex items-center gap-2">{tr("uc.d.value")} <SimMark /></span>} className="lg:col-span-2">
        <div className="grid gap-4 md:grid-cols-3">
          <dl>
            <Field label={tr("uc.d.activity")}><StatusTag value={activityLevel(u)} /></Field>
            <Field label={tr("uc.d.score")}>{valueScore(u)}</Field>
            <Field label={tr("uc.d.tier")}><StatusTag value={valueTier(u)} /></Field>
            <Field label={tr("uc.d.priority")}><StatusTag value={priority(state, u)} /></Field>
          </dl>
          <div>
            <div className="mb-2 text-xs text-muted-foreground">{tr("uc.d.symbols")}</div>
            <div className="flex flex-wrap gap-1">{u.tradeSymbols.length ? u.tradeSymbols.map((s) => <span key={s} className="rounded border px-1.5 py-0.5 font-mono text-xs">{s}</span>) : <span className="text-sm text-muted-foreground">—</span>}</div>
          </div>
          <div>
            <div className="mb-2 text-xs text-muted-foreground">{tr("uc.d.holdings")}</div>
            {u.holdings.length ? (
              <>
                <div className="flex h-3 overflow-hidden rounded-full">
                  {u.holdings.map((h, i) => <div key={h.asset} className={i === 0 ? "bg-primary" : "bg-primary/30"} style={{ width: `${h.pct}%` }} />)}
                </div>
                <div className="mt-1 flex gap-3 text-xs">{u.holdings.map((h) => <span key={h.asset}>{h.asset} {h.pct}%</span>)}</div>
              </>
            ) : <span className="text-sm text-muted-foreground">—</span>}
          </div>
        </div>
      </Section>
    </div>
  );
}

function UserTimeline({ u, onTask }: { u: Customer; onTask: (id: string) => void }) {
  const { tr } = useI18n();
  const { today } = useDemoStore();
  const [type, setType] = useState(ALL);
  const [range, setRange] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => [...u.timeline]
    .map((e) => ({ e, kind: eventKind(e, u) }))
    .filter(({ e, kind }) => (type === ALL || kind === type) && (range === "all" || daysSince(e.at, today) <= Number(range)))
    .sort((a, b) => b.e.at.localeCompare(a.e.at)), [u, type, range, today]);
  const label = (k: string) => (k === "first_trade" || k === "follow_trade" ? tr(`uc.ev.${k}`) : tr(`tl.${k}`));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <MiniSelect label={tr("uc.tl.filterType")} value={type} onChange={setType} options={[{ value: ALL, label: `${tr("uc.tl.filterType")}: ${tr("common.all")}` }, ...EVENT_KINDS.map((k) => ({ value: k, label: label(k) }))]} />
        <MiniSelect label={tr("uc.tl.filterTime")} value={range} onChange={setRange} options={["all", "7", "30", "90"].map((k) => ({ value: k, label: tr(`uc.tl.t.${k}`) }))} />
      </div>
      {list.length === 0 ? <EmptyState /> : (
        <ol className="relative ml-2 space-y-2 border-l pl-4" data-testid="user-timeline">
          {list.map(({ e, kind }) => {
            const src = eventSource(e.type);
            return (
              <li key={e.id} className="relative">
                <span className={`absolute -left-[21px] top-2 h-2.5 w-2.5 rounded-full border-2 border-card ${src === "compliance" ? "bg-destructive" : src === "agent" ? "bg-primary" : src === "ops" ? "bg-warning" : "bg-muted-foreground"}`} />
                <button type="button" className="w-full rounded-md px-2 py-1 text-left hover:bg-muted" onClick={() => setOpen(open === e.id ? null : e.id)}>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {label(kind)}
                    <span className="rounded bg-muted px-1.5 text-[11px] font-normal text-muted-foreground">{tr(`uc.src.${src}`)}</span>
                    {e.taskId && <span className="font-mono text-[11px] text-primary">{e.taskId}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{fmtTime(e.at)}</div>
                </button>
                {open === e.id && (
                  <dl className="mx-2 mb-2 rounded-md border bg-background px-3 py-1">
                    <Field label={tr("uc.tl.detail")}>{label(kind)}</Field>
                    <Field label={tr("uc.tl.source")}>{tr(`uc.src.${src}`)}</Field>
                    <Field label={tr("uc.tl.note")}>{e.note === e.type ? "—" : (tr(`ch.${e.note}`))}</Field>
                    <Field label={tr("uc.tl.task")}>{e.taskId ? <Button size="sm" variant="link" className="h-auto p-0 font-mono" onClick={() => onTask(e.taskId!)}>{e.taskId}</Button> : "—"}</Field>
                  </dl>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function AgentFollow({ u, onTask }: { u: Customer; onTask: (id: string) => void }) {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const sim = useSimulate();
  const tasks = state.tasks.filter((t) => t.customerId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const convs = state.conversations.filter((v) => v.customerId === u.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const latest = tasks[0];
  const agentName = (id: string) => state.agents.find((a) => a.id === id)?.name ?? id;
  const strat = (id: string) => state.strategies.find((s) => s.id === id)?.name ?? id;
  const feedback = (taskId: string) => {
    const v = state.conversations.find((c) => c.taskId === taskId);
    const m = v?.messages.filter((x) => x.from === "user").at(-1);
    return m?.text ?? "—";
  };
  const conv = convs[0];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Section title={tr("uc.d.tab.agent")}>
          <dl>
            <Field label={tr("uc.d.currentAgent")}>{latest ? agentName(latest.agentId) : agentName(`AG-${agentFor(u) === "kyc" ? "KYC" : agentFor(u) === "deposit" ? "DEP" : "REA"}`)}</Field>
            <Field label={tr("uc.col.follow")}><StatusTag value={u.agentFollowUp} /></Field>
            <Field label={tr("uc.d.intent")}><StatusTag value={latestIntent(state, u.id)} /></Field>
            <Field label={tr("uc.d.blockerShort")}>{u.blocker ? tr(`e.${u.blocker}`) : "—"}</Field>
          </dl>
        </Section>
        <Section title={<span className="flex items-center gap-2">{tr("uc.d.actions")} <SimMark kind="result" /></span>}>
          <div className="flex flex-wrap gap-2">
            {(["in_app", "email", "im"] as Channel[]).map((ch) => (
              <Button key={ch} size="sm" variant="outline" onClick={() => sim({ type: "agentGuide", customerId: u.id, channel: ch })}><Bot className="h-3.5 w-3.5" />{tr("uc.d.guide")} · {tr(`ch.${ch}`)}</Button>
            ))}
            <Button size="sm" variant="outline" disabled={!conv} onClick={() => conv && sim({ type: "userReply", conversationId: conv.id, text: tr("uc.d.replyText") })}><MessageSquare className="h-3.5 w-3.5" />{tr("uc.d.userReply")}</Button>
          </div>
          {!conv && <p className="mt-2 text-xs text-muted-foreground">{tr("uc.d.noConv")}</p>}
          <p className="mt-3 text-xs text-muted-foreground">{tr("uc.scen.hint")}</p>
        </Section>
      </div>
      <Section title={tr("uc.d.tasks")}>
        {tasks.length === 0 ? <EmptyState title={tr("uc.d.noTasks")} /> : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                {["f.agent", "uc.tl.task", "uc.d.reason", "uc.d.blockerShort", "f.strategy", "f.channel", "f.executedAt", "f.status", "uc.d.feedback", "uc.d.needHandoff"].map((h) => <TableHead key={h} className="whitespace-nowrap">{tr(h)}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>
                {tasks.map((t) => (
                  <TableRow key={t.id} className="cursor-pointer" onClick={() => onTask(t.id)}>
                    <TableCell className="whitespace-nowrap text-xs">{agentName(t.agentId)}</TableCell>
                    <TableCell className="font-mono text-xs text-primary">{t.id}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{tr(`e.${t.triggerReason.replace("blocker_", "")}`)}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{tr(`e.${t.title.split(":")[1] ?? "none"}`)}</TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs">{strat(t.strategyId)}</TableCell>
                    <TableCell className="text-xs">{tr(`ch.${t.channel}`)}</TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{fmtTime(t.executedAt ?? t.createdAt)}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="max-w-[12rem] truncate text-xs">{feedback(t.id)}</TableCell>
                    <TableCell className="text-xs">{t.handoff ? tr("f.yes") : tr("f.no")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Section>
      <Section title={tr("uc.d.convs")}>
        {convs.length === 0 ? <EmptyState /> : <div className="space-y-3">{convs.slice(0, 3).map((v) => <ConversationView key={v.id} conv={v} />)}</div>}
      </Section>
      <Section title={tr("uc.d.handoffs")}>
        {u.ops.history.filter((h) => h.kind === "take_over" || h.kind === "handled").length === 0 && !tasks.some((t) => t.handoff) ? <EmptyState /> : (
          <ul className="divide-y text-sm">
            {tasks.filter((t) => t.handoff).map((t) => <li key={t.id} className="py-1.5">{t.id} · {agentName(t.agentId)} → {tr("e.handoff")} · {fmtTime(t.createdAt)}</li>)}
            {u.ops.history.filter((h) => h.kind === "take_over" || h.kind === "handled").map((h) => <li key={h.id} className="py-1.5">{tr(`uc.ops.k.${h.kind}`)} · {h.owner} · {fmtTime(h.at)}</li>)}
          </ul>
        )}
      </Section>
    </div>
  );
}

function ExperimentInfo({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const e = state.experiments.find((x) => x.id === "EXP-001");
  if (!e || !u.kycCohort) return <EmptyState title={tr("uc.d.exp.none")} />;
  const st = experimentStats(state, e);
  const exposed = u.experimentGroup === "treatment" && state.tasks.some((t) => t.customerId === u.id && t.agent === "kyc");
  const converted = u.kycStatus === "passed";
  const assigned = u.timeline.find((x) => x.type === "register")?.at ?? u.registeredAt;
  return (
    <Section title={<span className="flex items-center gap-2">{e.name} <StatusTag value={e.status} /></span>}>
      <dl>
        <Field label="ID"><span className="font-mono">{e.id}</span></Field>
        <Field label={tr("uc.d.exp.goal")}>{tr(`e.${e.goal}`)}</Field>
        <Field label={tr("uc.d.exp.group")}><StatusTag value={u.experimentGroup} tone={u.experimentGroup === "treatment" ? "info" : "neutral"} /></Field>
        <Field label={tr("uc.d.exp.assigned")}>{fmtTime(assigned)}</Field>
        <Field label={tr("uc.d.exp.exposed")}>{exposed ? tr("f.yes") : tr("f.no")}</Field>
        <Field label={tr("uc.d.exp.converted")}>{converted ? tr("f.yes") : tr("f.no")}</Field>
        <Field label="Lift">{(st.absLift * 100).toFixed(1)} pp · {st.incremental}</Field>
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{tr("uc.d.exp.note", { id: e.id })}</p>
    </Section>
  );
}

function ConsentInfo({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const sim = useSimulate();
  const chans: ConsentChannel[] = ["in_app", "email", "im"];
  return (
    <div className="space-y-4">
      <Section title={tr("uc.d.tab.consent")}>
        <Table>
          <TableHeader><TableRow>
            {["uc.d.c.channel", "uc.d.c.status", "uc.d.c.grantedAt", "uc.d.c.revokedAt", ""].map((h, i) => <TableHead key={i}>{h ? tr(h) : ""}</TableHead>)}
          </TableRow></TableHeader>
          <TableBody>
            {chans.map((ch) => {
              const on = u.consent[ch];
              const since = consentSince(u, ch);
              return (
                <TableRow key={ch} data-testid={`consent-${ch}`}>
                  <TableCell className="font-medium">{tr(`ch.${ch}`)}</TableCell>
                  <TableCell><StatusTag value={on ? "valid" : "rejected"} label={tr(on ? "uc.d.c.on" : "uc.d.c.off")} /></TableCell>
                  <TableCell className="text-xs">{since.grantedAt ? fmtTime(since.grantedAt) : "—"}</TableCell>
                  <TableCell className="text-xs">{since.revokedAt ? fmtTime(since.revokedAt) : "—"}</TableCell>
                  <TableCell className="text-right">
                    {ch === "in_app" ? <span className="text-xs text-muted-foreground">{tr("uc.d.c.required")}</span> : on ? (
                      <ConfirmDialog destructive title={tr("uc.d.c.revokeConfirm", { c: tr(`ch.${ch}`) })} description={tr("uc.d.c.revokeDesc")} confirmLabel={tr("uc.d.c.revoke")}
                        onConfirm={() => sim({ type: "setConsent", customerId: u.id, channel: ch, granted: false })}
                        trigger={<Button size="sm" variant="outline" className="h-7">{tr("uc.d.c.revoke")}</Button>} />
                    ) : <Button size="sm" variant="outline" className="h-7" onClick={() => sim({ type: "setConsent", customerId: u.id, channel: ch, granted: true })}>{tr("uc.d.c.grant")}</Button>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Section>
      <Section title={<span className="flex items-center gap-2">{tr("uc.d.actions")} <SimMark kind="decision" /></span>}>
        <p className="mb-3 text-sm text-muted-foreground">{tr("uc.d.c.test")}</p>
        <div className="flex flex-wrap gap-2">
          {(["email", "im"] as const).map((ch) => (
            <Button key={ch} size="sm" variant="outline" onClick={() => sim({ type: "createTask", customerId: u.id, agent: agentFor(u), channel: ch })}>
              <ShieldOff className="h-3.5 w-3.5" />{tr("uc.d.tryChannel", { c: tr(`ch.${ch}`) })}
            </Button>
          ))}
        </div>
      </Section>
    </div>
  );
}

function OpsInfo({ u }: { u: Customer }) {
  const { tr } = useI18n();
  const sim = useSimulate();
  const [owner, setOwner] = useState(u.owner);
  const [note, setNote] = useState("");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Section title={tr("uc.d.tab.ops")}>
        <dl>
          <Field label={tr("uc.d.ops.owner")}>{u.owner}</Field>
          <Field label={tr("uc.d.ops.status")}><StatusTag value={u.ops.status} /></Field>
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          <MiniSelect label={tr("uc.d.ops.owner")} value={owner} onChange={setOwner} className="h-8 w-32" options={OWNERS.map((o) => ({ value: o, label: o }))} />
          <Button size="sm" variant="outline" className="h-8" disabled={owner === u.owner} onClick={() => sim({ type: "assignOwner", customerIds: [u.id], owner })}>{tr("uc.d.ops.assign")}</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ConfirmDialog title={tr("uc.d.ops.takeConfirm", { o: u.owner })} description={tr("uc.d.ops.takeDesc")} confirmLabel={tr("uc.d.ops.take")}
            onConfirm={() => sim({ type: "takeOver", customerId: u.id })}
            trigger={<Button size="sm" disabled={u.ops.status === "taken"}><UserCheck className="h-3.5 w-3.5" />{tr("uc.d.ops.take")}</Button>} />
          <Button size="sm" variant="outline" disabled={u.ops.status === "done"} onClick={() => sim({ type: "markHandled", customerId: u.id })}>{tr("uc.d.ops.handled")}</Button>
        </div>
        <div className="mt-4 space-y-2">
          <Textarea aria-label={tr("uc.d.ops.note")} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("uc.d.ops.notePh")} rows={3} />
          <Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => { sim({ type: "addOpsNote", customerId: u.id, text: note }); setNote(""); }}>{tr("uc.d.ops.note")}</Button>
        </div>
      </Section>
      <Section title={tr("uc.d.ops.history")}>
        {u.ops.history.length === 0 ? <EmptyState /> : (
          <ul className="divide-y text-sm" data-testid="ops-history">
            {[...u.ops.history].reverse().map((h) => (
              <li key={h.id} className="py-1.5">
                <div className="flex flex-wrap items-center gap-2"><StatusTag value={h.kind} label={tr(`uc.ops.k.${h.kind}`)} tone="info" /><span className="text-xs text-muted-foreground">{h.owner} · {fmtTime(h.at)}</span></div>
                <div className="mt-0.5 text-sm">{h.text === "manual_takeover" || h.text === "handled" || h.text === "high_value" ? tr(`uc.ops.k.${h.kind}`) : h.text}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function TaskDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const task = id ? state.tasks.find((t) => t.id === id) : undefined;
  const conv = task ? state.conversations.find((v) => v.taskId === task.id) : undefined;
  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{tr("uc.d.openTask")} · {task?.id}</DialogTitle></DialogHeader>
        {task && <TaskDetail task={task} />}
        {conv ? <ConversationView conv={conv} /> : <p className="text-xs text-muted-foreground">{tr("uc.d.noConv")}</p>}
      </DialogContent>
    </Dialog>
  );
}
