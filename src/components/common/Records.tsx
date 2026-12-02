import type { AgentTask, AuditLog, Conversation, LifecycleEvent } from "@/lib/mock/types";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";
import { StatusTag } from "./StatusTag";
import { EmptyState } from "./States";

export const fmtTime = (iso: string) => iso.replace("T", " ").slice(0, 16);

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export function Timeline({ events }: { events: LifecycleEvent[] }) {
  const { tr } = useI18n();
  if (!events.length) return <EmptyState />;
  const list = [...events].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <ol className="relative ml-2 space-y-3 border-l pl-4">
      {list.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
          <div className="text-sm font-medium">{tr(`tl.${e.type}`)}{e.note !== e.type && <span className="ml-1.5 text-xs text-muted-foreground">· {tr(`ch.${e.note}`)}</span>}</div>
          <div className="text-xs text-muted-foreground">{fmtTime(e.at)}</div>
        </li>
      ))}
    </ol>
  );
}

export function TaskDetail({ task }: { task: AgentTask }) {
  const { t, tr } = useI18n();
  return (
    <dl>
      <Field label={t("f.id")}><span className="font-mono">{task.id}</span></Field>
      <Field label={t("f.status")}><StatusBadge status={task.status} /></Field>
      <Field label={t("f.agent")}>{task.agentId}</Field>
      <Field label={t("f.channel")}>{tr(`ch.${task.channel}`)}</Field>
      <Field label={t("f.trigger")}>{tr(`e.${task.triggerReason.replace("blocker_", "")}`)}</Field>
      <Field label={t("f.stage")}>{tr(`e.${task.userStage}`)}</Field>
      <Field label={t("f.strategy")}><span className="font-mono text-xs">{task.strategyId}</span></Field>
      <Field label={t("f.content")}>{task.content}</Field>
      <Field label={t("f.executedAt")}>{task.executedAt ? fmtTime(task.executedAt) : "—"}</Field>
      <Field label={t("f.result")}>{task.result ? tr(`e.${task.result}`) : "—"}</Field>
      <Field label={t("f.handoff")}>{task.handoff ? t("f.yes") : t("f.no")}</Field>
      {task.failReason && <Field label={t("f.failReason")}><StatusTag value={task.failReason} tone="danger" /></Field>}
    </dl>
  );
}

export function ConversationView({ conv }: { conv: Conversation }) {
  const { t, tr } = useI18n();
  return (
    <div className="rounded-md border">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
        <span className="font-mono">{conv.id}</span>
        <span className="text-muted-foreground">{tr(`ch.${conv.channel}`)}</span>
        <StatusTag value={conv.status} />
        {conv.intent && <span className="text-muted-foreground">{t("f.intent")}: {tr(`e.${conv.intent}`)} · {tr(`e.${conv.intentLevel}`)}</span>}
      </div>
      <div className="space-y-2 p-3">
        {conv.messages.length === 0 && <div className="text-xs text-muted-foreground">{t("common.empty")}</div>}
        {conv.messages.map((m) => (
          <div key={m.id} className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[80%] rounded-lg px-3 py-1.5 text-sm", m.from === "user" ? "bg-primary text-primary-foreground" : m.from === "human" ? "bg-warning-soft" : "bg-muted")}>
              {m.text}
              <div className="mt-0.5 text-[10px] opacity-70">{m.from} · {fmtTime(m.at)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuditLogList({ logs, limit = 8 }: { logs: AuditLog[]; limit?: number }) {
  const { tr } = useI18n();
  if (!logs.length) return <EmptyState />;
  return (
    <ul className="divide-y">
      {logs.slice(0, limit).map((l) => (
        <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2 text-sm">
          <div className="min-w-0">
            <div className="truncate font-medium">{tr(`act.${l.action}`)} <span className="font-normal text-muted-foreground">· {l.detail}</span></div>
            <div className="text-xs text-muted-foreground">{fmtTime(l.at)} · {l.actor}{l.before || l.after ? ` · ${l.before ?? "—"} → ${l.after ?? "—"}` : ""}</div>
          </div>
          <StatusTag value={l.result} />
        </li>
      ))}
    </ul>
  );
}
