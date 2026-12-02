import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataTable, type Column } from "@/components/common/DataTable";
import { DetailDrawer } from "@/components/common/DetailDrawer";
import { FormDialog } from "@/components/common/FormDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatCard } from "@/components/common/StatCard";
import { StatusTag } from "@/components/common/StatusTag";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SimMark } from "@/components/common/SimMark";
import { AgentPicker, DateRangePicker, UserPicker } from "@/components/common/Pickers";
import { AuditLogList, ConversationView, Field, TaskDetail, Timeline, fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { useI18n } from "@/lib/i18n";
import { experimentStats, useDemoStore } from "@/lib/store";
import { DEFAULT_BILLING } from "@/lib/mock/seed";
import type { AuditLog, Channel } from "@/lib/mock/types";

const ENTITIES = ["customers", "agents", "tasks", "conversations", "strategies", "channels", "experiments", "rules", "blocks", "bills", "audit", "integrations"] as const;
const REGIONS = ["SG", "HK", "AE", "TR", "BR", "VN", "PH", "NG"];

export function DemoConsole() {
  const { t, tr } = useI18n();
  const { state, metrics } = useDemoStore();
  const sim = useSimulate();
  const [userId, setUserId] = useState<string>(state.customers.find((c) => c.stage === "registered_no_kyc")?.id ?? "");
  const [agentId, setAgentId] = useState("AG-KYC");
  const [channel, setChannel] = useState<Channel>("in_app");
  const [msg, setMsg] = useState("");
  const [checkText, setCheckText] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [nick, setNick] = useState("");
  const [region, setRegion] = useState("SG");
  const [range, setRange] = useState<DateRange | undefined>();
  const [expId, setExpId] = useState("EXP-002");

  const user = state.customers.find((c) => c.id === userId);
  const userTasks = state.tasks.filter((x) => x.customerId === userId);
  const task = userTasks[0];
  const userConvs = state.conversations.filter((c) => c.customerId === userId);
  const conv = userConvs[0];
  const agent = state.agents.find((a) => a.id === agentId);
  const exp = state.experiments.find((e) => e.id === expId);
  const expS = exp ? experimentStats(state, exp) : null;
  const p = state.billingParams;
  const b = metrics.billing;
  const period = "2026-12";

  const auditRows = useMemo(() => state.audit.filter((l) => {
    if (!range?.from) return true;
    const d = l.at.slice(0, 10);
    const f = range.from.toISOString().slice(0, 10);
    const to = (range.to ?? range.from).toISOString().slice(0, 10);
    return d >= f && d <= to;
  }), [state.audit, range]);
  const auditCols: Column<AuditLog>[] = [
    { key: "at", header: t("f.time"), cell: (l) => <span className="whitespace-nowrap text-xs">{fmtTime(l.at)}</span> },
    { key: "actor", header: t("f.actor"), cell: (l) => <span className="text-xs">{l.actor}</span> },
    { key: "action", header: t("f.action"), cell: (l) => tr(`act.${l.action}`) },
    { key: "module", header: t("f.module"), cell: (l) => <span className="font-mono text-xs">{l.module}</span> },
    { key: "obj", header: `${t("f.user")} / ${t("f.task")}`, cell: (l) => <span className="font-mono text-xs">{[l.customerId, l.taskId].filter(Boolean).join(" · ") || "—"}</span> },
    { key: "chg", header: t("f.change"), cell: (l) => <span className="text-xs">{l.before || l.after ? `${l.before ?? "—"} → ${l.after ?? "—"}` : "—"}</span> },
    { key: "res", header: t("f.result"), cell: (l) => <StatusTag value={l.result} /> },
    { key: "detail", header: t("f.detail"), cell: (l) => <span className="line-clamp-1 max-w-56 text-xs text-muted-foreground">{l.detail}</span> },
  ];

  const Btn = ({ a, label }: { a: Parameters<typeof sim>[0]; label?: string }) => (
    <Button size="sm" variant="outline" onClick={() => sim(a)}>{label ?? tr(`act.${a.type}`)}</Button>
  );

  return (
    <Card className="mt-6">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-base">{t("con.title")}</CardTitle>
          <SimMark />
        </div>
        <p className="text-sm text-muted-foreground">{t("con.desc")}</p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="simulate">
          <TabsList className="flex h-auto flex-wrap justify-start">
            <TabsTrigger value="overview">{t("con.tab.overview")}</TabsTrigger>
            <TabsTrigger value="simulate">{t("con.tab.simulate")}</TabsTrigger>
            <TabsTrigger value="billing">{t("con.tab.billing")}</TabsTrigger>
            <TabsTrigger value="audit">{t("con.tab.audit")}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4">
            <h3 className="mb-2 text-sm font-medium">{t("con.entities")}</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {ENTITIES.map((k) => <StatCard key={k} label={tr(`ent.${k}`)} value={(state[k] as unknown[]).length.toLocaleString()} />)}
            </div>
          </TabsContent>

          <TabsContent value="simulate" className="mt-4 space-y-5">
            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.userOps")}</h3>
              <div className="flex flex-wrap items-center gap-2">
                <UserPicker value={userId} onChange={setUserId} />
                <Button size="sm" variant="secondary" disabled={!user} onClick={() => setDrawer(true)}>{t("con.openUser")}</Button>
                <Button size="sm" onClick={() => setCreateOpen(true)}>{t("con.createUser")}</Button>
              </div>
              {user && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <StatusTag value={user.stage} /> <StatusTag value={user.kycStatus} /> <StatusTag value={user.experimentGroup} />
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {(["passKyc", "rejectKyc", "resubmitKyc", "deposit", "firstTrade", "goDormant", "reactivate"] as const).map((k) => <Btn key={k} a={{ type: k, customerId: userId }} />)}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.taskOps")}</h3>
              <div className="flex flex-wrap items-center gap-2">
                <AgentPicker value={agentId} onChange={setAgentId} />
                {agent && <StatusTag value={agent.status} />}
                {agent && <Btn a={{ type: "setAgentStatus", agentId, status: agent.status === "running" ? "paused" : "running" }} />}
                {agent && <Btn a={{ type: "updateAgentConfig", agentId, config: { tone: agent.config.tone === "friendly" ? "formal" : "friendly" } }} />}
                <Select value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                  <SelectTrigger className="h-9 w-36" aria-label={t("f.channel")}><SelectValue /></SelectTrigger>
                  <SelectContent>{(["in_app", "email", "im"] as Channel[]).map((c) => <SelectItem key={c} value={c}>{tr(`ch.${c}`)}</SelectItem>)}</SelectContent>
                </Select>
                {agent && <Btn a={{ type: "createTask", customerId: userId, agent: agent.kind, channel }} label={t("con.createTask")} />}
              </div>
              <div className="text-xs text-muted-foreground">{task ? <>{t("con.latestTask")}: <span className="font-mono">{task.id}</span> <StatusBadge status={task.status} /></> : t("con.noTask")}</div>
              {task && (
                <div className="flex flex-wrap gap-2">
                  {(["runTask", "completeTask", "failTask", "handoffTask", "cancelTask"] as const).map((k) => <Btn key={k} a={{ type: k, taskId: task.id }} />)}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.convOps")}</h3>
              <div className="flex flex-wrap gap-2">
                <Btn a={{ type: "createConversation", customerId: userId, agentId, channel, ...(task ? { taskId: task.id } : {}) }} label={t("con.newConv")} />
                {conv && <Btn a={{ type: "userIntent", conversationId: conv.id, intent: "ask_documents", level: "high" }} label={t("con.intent")} />}
                {conv && <Btn a={{ type: "detectBlocker", conversationId: conv.id, blocker: "documents" }} label={t("con.detect")} />}
                {conv && <Btn a={{ type: "conversationHandoff", conversationId: conv.id }} />}
              </div>
              {conv && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Input className="h-9 w-full sm:w-80" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("con.msgPlaceholder")} aria-label={t("con.msgPlaceholder")} />
                    <Button size="sm" variant="outline" disabled={!msg.trim()} onClick={() => { sim({ type: "agentMessage", conversationId: conv.id, text: msg }); setMsg(""); }}>{t("con.agentSay")}</Button>
                    <Button size="sm" variant="outline" disabled={!msg.trim()} onClick={() => { sim({ type: "userReply", conversationId: conv.id, text: msg }); setMsg(""); }}>{t("con.userSay")}</Button>
                  </div>
                  <ConversationView conv={conv} />
                </>
              )}
            </section>

            <section className="space-y-2">
              <div className="flex items-center gap-2"><h3 className="text-sm font-medium">{t("con.channelOps")}</h3><SimMark kind="channel" /></div>
              <div className="grid gap-2 md:grid-cols-2">
                {state.channels.filter((c) => c.connection !== "reserved").map((c) => (
                  <div key={c.id} className="rounded-md border p-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{tr(`ch.${c.id}`)}</span><StatusTag value={c.connection} /><StatusTag value={c.authorization} />
                      <span className="ml-auto text-xs text-muted-foreground">{c.succeeded}/{c.sent} · {c.sentToday}/{c.rateLimitPerDay}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Btn a={{ type: "connectChannel", channel: c.id, connected: true }} />
                      <Btn a={{ type: "connectChannel", channel: c.id, connected: false }} label={tr("act.disconnectChannel")} />
                      <Btn a={{ type: "sendMessage", channel: c.id, outcome: "success" }} label={tr("act.sendOk")} />
                      <Btn a={{ type: "sendMessage", channel: c.id, outcome: "failed" }} label={tr("act.sendFail")} />
                      <Btn a={{ type: "revokeChannelAuth", channel: c.id }} />
                      <Btn a={{ type: "rateLimitChannel", channel: c.id }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.expOps")}</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={expId} onValueChange={setExpId}>
                  <SelectTrigger className="h-9 w-64" aria-label={t("con.expOps")}><SelectValue /></SelectTrigger>
                  <SelectContent>{state.experiments.map((e) => <SelectItem key={e.id} value={e.id}>{e.id} · {e.name}</SelectItem>)}</SelectContent>
                </Select>
                {exp && <StatusTag value={exp.status} />}
                <Btn a={{ type: "createExperiment", name: `Demo 实验 ${state.experiments.length + 1}`, goal: "first_deposit", holdoutPct: 20, expType: "ab" }} />
              </div>
              {exp && expS && (
                <>
                  <div className="text-xs text-muted-foreground">
                    {tr("e.treatment")} {expS.treatment.conversions}/{expS.treatment.users} ({(expS.treatment.rate * 100).toFixed(1)}%) · {tr("e.control")} {expS.control.conversions}/{expS.control.users} ({(expS.control.rate * 100).toFixed(1)}%) · Holdout {exp.holdoutPct}% · +{(expS.absLift * 100).toFixed(1)}pp / +{(expS.relLift * 100).toFixed(1)}%
                    {exp.reportAt && ` · ${tr("act.generateReport")} ${fmtTime(exp.reportAt)}`}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Btn a={{ type: "assignUsers", experimentId: exp.id, count: 50 }} />
                    <Btn a={{ type: "simulateExposure", experimentId: exp.id, count: 20 }} />
                    <Btn a={{ type: "simulateConversion", experimentId: exp.id, group: "treatment", count: 5 }} />
                    <Btn a={{ type: "setExperimentStatus", experimentId: exp.id, status: exp.status === "paused" ? "running" : "paused" }} label={tr(exp.status === "paused" ? "act.resumeExperiment" : "act.pauseExperiment")} />
                    <Btn a={{ type: "generateReport", experimentId: exp.id }} />
                  </div>
                </>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.ruleOps")}</h3>
              <div className="flex flex-wrap gap-2">
                <Input className="h-9 w-full sm:w-96" value={checkText} onChange={(e) => setCheckText(e.target.value)} placeholder={t("con.testText")} aria-label={t("con.testText")} />
                <Button size="sm" variant="outline" disabled={!checkText.trim()} onClick={() => sim({ type: "testContent", text: checkText })}>{t("con.runCheck")}</Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {state.rules.map((r) => (
                  <Button key={r.id} size="sm" variant="ghost" className="h-7 gap-1.5 text-xs" onClick={() => sim({ type: "toggleRule", id: r.id })}>
                    {r.name} <StatusTag value={r.enabled ? "running" : "paused"} /> <span className="text-muted-foreground">{r.hits}</span>
                  </Button>
                ))}
              </div>
              {state.blocks.filter((x) => x.review === "pending").slice(0, 3).map((x) => (
                <div key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <span className="min-w-0 truncate"><span className="font-mono text-xs">{x.ruleId}</span> · {x.excerpt}</span>
                  <div className="flex gap-1.5">
                    <Btn a={{ type: "reviewBlock", id: x.id, decision: "approved" }} label={tr("e.approved")} />
                    <Btn a={{ type: "reviewBlock", id: x.id, decision: "rejected" }} label={tr("e.rejected")} />
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">{t("con.intOps")}</h3>
              <div className="flex flex-wrap gap-2">
                <Btn a={{ type: "upsertIntegration", integration: { id: "", name: `Demo 数据源 ${state.integrations.length + 1}`, source: "CSV Upload (Demo)", kind: "rest", status: "disconnected", fieldMapping: [{ from: "uid", to: "id" }], masking: "on", customerStorage: true } }} />
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {state.integrations.map((it) => (
                  <div key={it.id} className="rounded-md border p-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{it.name}</span><StatusTag value={it.status} />
                      <span className="text-xs text-muted-foreground">{it.fieldMapping.length} fields · masking {it.masking}{it.syncLogs[0] ? ` · ${fmtTime(it.syncLogs[0].at)} · ${it.syncLogs[0].rows} rows` : ""}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Btn a={{ type: "syncIntegration", id: it.id, ok: true }} />
                      <Btn a={{ type: "syncIntegration", id: it.id, ok: false }} label={tr("act.syncFail")} />
                      <Btn a={{ type: "setMasking", id: it.id, masking: it.masking === "on" ? "off" : "on" }} />
                      <Btn a={{ type: "editMapping", id: it.id, fieldMapping: [...it.fieldMapping, { from: `field_${it.fieldMapping.length + 1}`, to: "tags" }] }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="billing" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><SimMark kind="pending" /> {t("con.billingNote")}</div>
            <div className="grid gap-3 sm:grid-cols-3">
              {([["baseFee", "f.baseFee"], ["kycFeePerIncremental", "f.perUser"], ["monthlyCap", "f.cap"]] as const).map(([k, l]) => (
                <div key={k} className="space-y-1">
                  <Label htmlFor={`bp-${k}`}>{t(l)}</Label>
                  <Input id={`bp-${k}`} type="number" min={0} value={p[k]} onChange={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v) && v >= 0) sim({ type: "updateBillingParams", params: { [k]: v } });
                  }} />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <StatCard label={t("f.incremental")} value={metrics.kycIncremental} />
              <StatCard label={t("f.rawFee")} value={`${b.rawPerformanceFee.toLocaleString()} USDT`} />
              <StatCard label={t("f.fee")} value={`${b.performanceFee.toLocaleString()} USDT`} hint={b.capApplied ? <StatusTag value="blocked" label={t("f.cap")} tone="warning" /> : undefined} extra={<SimMark kind="estimate" className="mt-1" />} />
              <StatCard label={t("f.baseFee")} value={`${b.baseFee.toLocaleString()} USDT`} />
              <StatCard label={t("f.total")} value={`${b.total.toLocaleString()} USDT`} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn a={{ type: "simulateCap" }} />
              <Btn a={{ type: "updateBillingParams", params: { ...DEFAULT_BILLING } }} label={t("con.restore")} />
              <Btn a={{ type: "generateBill", period, incrementalKyc: metrics.kycIncremental }} label={t("con.genBill")} />
            </div>
            <h3 className="text-sm font-medium">{t("con.bills")}</h3>
            <div className="space-y-2">
              {[...state.bills].reverse().map((bl) => (
                <div key={bl.id} className="grid grid-cols-1 gap-2 rounded-md border p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono">{bl.id}</span><span className="text-muted-foreground">{bl.client}</span><StatusTag value={bl.status} /><StatusTag value={bl.reconciliation} /></div>
                    <div className="text-xs text-muted-foreground">{bl.baseFee} + {bl.incrementalKyc} × {bl.feePerUser} → {bl.performanceFee}{bl.capApplied ? ` (cap ${bl.monthlyCap})` : ""} = <b>{bl.total} USDT</b></div>
                  </div>
                  {bl.status !== "confirmed" && (
                    <div className="flex flex-wrap gap-1.5">
                      <Btn a={{ type: "reconcileBill", id: bl.id, matched: true }} label={t("con.reconcile")} />
                      <Btn a={{ type: "reconcileBill", id: bl.id, matched: false }} label={t("con.mismatch")} />
                      <ConfirmDialog trigger={<Button size="sm">{t("con.confirmBill")}</Button>} title={`${t("con.confirmBill")} ${bl.id}?`} description={`${bl.total} USDT`} onConfirm={() => sim({ type: "confirmBill", id: bl.id })} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="audit" className="mt-4">
            <DataTable
              rows={auditRows} columns={auditCols} rowKey={(l) => l.id}
              searchText={(l) => `${l.id} ${l.action} ${tr(`act.${l.action}`)} ${l.detail} ${l.customerId ?? ""} ${l.taskId ?? ""}`}
              filters={[
                { key: "result", label: t("f.result"), options: ["success", "failed", "blocked"].map((v) => ({ value: v, label: tr(`e.${v}`) })), get: (l) => l.result },
                { key: "module", label: t("f.module"), options: [...new Set(state.audit.map((l) => l.module))].map((v) => ({ value: v, label: v })), get: (l) => l.module },
              ]}
              toolbar={<DateRangePicker value={range} onChange={setRange} />}
            />
          </TabsContent>
        </Tabs>

        {user && (
          <DetailDrawer open={drawer} onOpenChange={setDrawer} title={<span className="font-mono">{user.id} · {user.maskedName}</span>} description={<SimMark />}>
            <dl>
              <Field label={t("f.stage")}><StatusTag value={user.stage} /></Field>
              <Field label={t("f.kyc")}><StatusTag value={user.kycStatus} /></Field>
              {user.kycRejectReason && <Field label={t("f.rejectReason")}>{tr(`e.${user.kycRejectReason}`)}</Field>}
              <Field label={t("f.deposit")}>{tr(`e.${user.depositStatus}`)}</Field>
              <Field label={t("f.level")}>{user.level}</Field>
              <Field label={t("f.trades")}>{user.tradeCount}</Field>
              <Field label={t("f.symbols")}>{user.tradeSymbols.join(", ") || "—"}</Field>
              <Field label={t("f.holdings")}>{user.holdings.map((h) => `${h.asset} ${h.pct}%`).join(" / ") || "—"}</Field>
              <Field label={t("f.group")}>{tr(`e.${user.experimentGroup}`)}</Field>
              <Field label={t("f.consent")}>{(["in_app", "email", "im"] as const).filter((k) => user.consent[k]).map((k) => tr(`ch.${k}`)).join(" · ")}</Field>
              <Field label={t("f.tags")}>{user.tags.join(", ") || "—"}</Field>
              <Field label={t("f.follow")}><StatusTag value={user.agentFollowUp} /></Field>
              <Field label={t("f.owner")}>{user.owner}</Field>
              <Field label={t("f.lastLogin")}>{fmtTime(user.lastLoginAt)}</Field>
            </dl>
            <section><h4 className="mb-2 text-sm font-medium">{t("f.tasks")}</h4>{task ? <TaskDetail task={task} /> : <div className="text-xs text-muted-foreground">{t("con.noTask")}</div>}</section>
            <section><h4 className="mb-2 text-sm font-medium">{t("f.conversations")}</h4><div className="space-y-2">{userConvs.slice(0, 2).map((c) => <ConversationView key={c.id} conv={c} />)}</div></section>
            <section><h4 className="mb-2 text-sm font-medium">{t("f.timeline")}</h4><Timeline events={user.timeline} /></section>
            <section><h4 className="mb-2 text-sm font-medium">{t("con.tab.audit")}</h4><AuditLogList logs={state.audit.filter((l) => l.customerId === user.id)} /></section>
          </DetailDrawer>
        )}

        <FormDialog open={createOpen} onOpenChange={setCreateOpen} title={t("con.createUser")} description={tr("mark.data")}
          onSubmit={() => { sim({ type: "createUser", region, nickname: nick }); setNick(""); }}>
          <div className="space-y-1"><Label htmlFor="nu-nick">{t("con.nickname")}</Label><Input id="nu-nick" value={nick} onChange={(e) => setNick(e.target.value)} /></div>
          <div className="space-y-1">
            <Label>{t("con.region")}</Label>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger aria-label={t("con.region")}><SelectValue /></SelectTrigger>
              <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </FormDialog>
      </CardContent>
    </Card>
  );
}
