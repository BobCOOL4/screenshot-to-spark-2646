import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FileText, Hand, Home, MessageSquare, RotateCcw, Upload, X, XCircle, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusTag } from "@/components/common/StatusTag";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { MiniSelect } from "@/components/customers/shared";
import type { EngineAction } from "@/lib/engine";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { flowNode } from "@/lib/kyc";
import { cn } from "@/lib/utils";
import { ChatLog } from "./Chat";
import { ALL, useStrategyName } from "./ui";

export function Conversations({ selected }: { selected?: string | undefined }) {
  const { tr, lang } = useI18n();
  const { state } = useDemoStore();
  const sim = useSimulate();
  const navigate = useNavigate({ from: "/kyc-agent/conversations" });
  const stName = useStrategyName();
  const [q, setQ] = useState("");
  const [st, setSt] = useState(ALL);
  const list = state.conversations.filter((v) => v.agentId === "AG-KYC")
    .filter((v) => (!q.trim() || `${v.id} ${v.customerId}`.toLowerCase().includes(q.trim().toLowerCase())) && (st === ALL || v.status === st))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const conv = state.conversations.find((v) => v.id === selected) ?? list[0];
  const u = conv && state.customers.find((c) => c.id === conv.customerId);
  const task = conv?.taskId ? state.tasks.find((t) => t.id === conv.taskId) : undefined;
  const closed = conv?.status === "closed";
  const pick = (id: string) => navigate({ search: { c: id } });
  const act = (a: EngineAction) => sim(a);

  const agentActs = conv ? [
    { icon: FileText, k: "sendMaterials", a: { type: "kycSend", conversationId: conv.id, template: "materials" } as EngineAction },
    { icon: Home, k: "sendAddress", a: { type: "kycSend", conversationId: conv.id, template: "address" } as EngineAction },
    { icon: XCircle, k: "explainReject", a: { type: "kycSend", conversationId: conv.id, template: "reject" } as EngineAction, dis: u?.kycStatus !== "rejected" },
    { icon: Bell, k: "remindResubmit", a: { type: "kycSend", conversationId: conv.id, template: "resubmit" } as EngineAction, dis: u?.stage !== "kyc_rejected" },
  ] : [];
  const userActs = conv ? [
    { icon: MessageSquare, k: "userReply", a: { type: "kycUserReply", conversationId: conv.id, reply: "ask" } as EngineAction },
    { icon: Upload, k: "userSubmit", a: { type: "kycUserSubmit", conversationId: conv.id } as EngineAction, dis: !(u?.kycStatus === "not_submitted" || u?.kycStatus === "rejected") },
    { icon: X, k: "userDecline", a: { type: "kycUserDecline", conversationId: conv.id } as EngineAction },
  ] : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="min-w-0 rounded-lg border bg-card">
        <div className="space-y-2 border-b p-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("cv.search")} aria-label={tr("cv.search")} className="h-9" />
          <MiniSelect className="h-9 w-full" label={tr("k.f.status")} value={st} onChange={setSt} options={[{ value: ALL, label: `${tr("k.f.status")}: ${tr("common.all")}` }, ...["open", "waiting_user", "handoff", "closed"].map((x) => ({ value: x, label: tr(`e.${x}`) }))]} />
        </div>
        <ul className="max-h-[640px] divide-y overflow-y-auto">
          {list.length === 0 && <li><EmptyState /></li>}
          {list.slice(0, 80).map((v) => {
            const cu = state.customers.find((c) => c.id === v.customerId);
            const last = v.messages.at(-1);
            return (
              <li key={v.id}>
                <button type="button" onClick={() => pick(v.id)} className={cn("w-full px-3 py-2.5 text-left transition-colors hover:bg-muted/60", conv?.id === v.id && "bg-accent")}>
                  <div className="flex items-center justify-between gap-2 text-xs"><span className="font-mono font-medium">{v.customerId}</span><span className="text-muted-foreground">{fmtTime(v.updatedAt)}</span></div>
                  <div className="mt-0.5 truncate text-sm">{last ? (lang === "en" && last.textEn ? last.textEn : last.text) : "—"}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className="font-mono text-[11px] text-muted-foreground">{v.id}</span>
                    <StatusTag value={v.status} />
                    {cu && <StatusTag value={cu.kycStatus} />}
                    <span className="text-[11px] text-muted-foreground">{tr(`ch.${v.channel}`)}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {!conv || !u ? <div className="rounded-lg border bg-card"><EmptyState title={tr("cv.pick")} /></div> : (
        <div className="min-w-0 rounded-lg border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-semibold"><span className="font-mono">{u.id}</span> · {u.maskedName} <StatusTag value={conv.status} /> <SimMark /></div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {conv.id} · {tr(`ch.${conv.channel}`)} · {tr("cv.kyc")}: {tr(`node.${flowNode(u)}`)} · {tr("cv.task")}: {task ? <span className="font-mono">{task.id}</span> : "—"} {task && <StatusBadge status={task.status} />} · {tr("k.col.strategy")}: {task ? stName(task.strategyId) : "—"}
              </div>
            </div>
          </div>
          <div className="max-h-[440px] min-h-[280px] overflow-y-auto bg-muted/20 p-4"><ChatLog conv={conv} /></div>
          <div className="space-y-2 border-t p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-xs text-muted-foreground">{tr("cv.agentActs")}</span>
              {agentActs.map((x) => <Button key={x.k} size="sm" variant="outline" className="h-8" disabled={closed || x.dis} onClick={() => act(x.a)}><x.icon className="mr-1 h-3.5 w-3.5" />{tr(`cv.a.${x.k}`)}</Button>)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-xs text-muted-foreground">{tr("cv.userActs")}</span>
              {userActs.map((x) => <Button key={x.k} size="sm" variant="secondary" className="h-8" disabled={closed || x.dis} onClick={() => act(x.a)}><x.icon className="mr-1 h-3.5 w-3.5" />{tr(`cv.a.${x.k}`)}</Button>)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-16 text-xs text-muted-foreground">{tr("cv.opsActs")}</span>
              <Button size="sm" variant="outline" className="h-8" disabled={closed || conv.status === "handoff"} onClick={() => act({ type: "conversationHandoff", conversationId: conv.id })}><Hand className="mr-1 h-3.5 w-3.5" />{tr("cv.a.handoff")}</Button>
              <Button size="sm" variant="outline" className="h-8" disabled={closed} onClick={() => act({ type: "closeConversation", conversationId: conv.id })}><RotateCcw className="mr-1 h-3.5 w-3.5" />{tr("cv.a.close")}</Button>
              {u.kycStatus === "pending_review" && <Button size="sm" className="h-8" onClick={() => act({ type: "passKyc", customerId: u.id })}>{tr("k.a.pass")}</Button>}
            </div>
            <p className="text-[11px] text-muted-foreground">{tr("cv.note")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
