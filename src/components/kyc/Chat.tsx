import { Bot, Check, CheckCheck, Headset, ShieldOff, User } from "lucide-react";
import { fmtTime } from "@/components/common/Records";
import { EmptyState } from "@/components/common/States";
import { useI18n } from "@/lib/i18n";
import type { Conversation } from "@/lib/mock/types";
import { cn } from "@/lib/utils";

/** Chat-style message list with send status and source for each message. */
export function ChatLog({ conv, className }: { conv: Conversation; className?: string }) {
  const { tr, lang } = useI18n();
  if (!conv.messages.length) return <EmptyState />;
  return (
    <div className={cn("space-y-3", className)}>
      {conv.messages.map((m) => {
        const mine = m.from === "user";
        const Icon = m.from === "user" ? User : m.from === "human" ? Headset : Bot;
        const blocked = m.status === "blocked";
        return (
          <div key={m.id} className={cn("flex items-end gap-2", mine ? "flex-row-reverse" : "flex-row")}>
            <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", mine ? "bg-muted text-foreground" : m.from === "human" ? "bg-warning-soft text-warning" : "bg-accent text-accent-foreground")}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className={cn("max-w-[78%] min-w-0", mine && "text-right")}>
              <div className={cn("inline-block rounded-2xl px-3 py-2 text-left text-sm leading-relaxed",
                mine ? "rounded-br-sm bg-primary text-primary-foreground" : m.from === "human" ? "rounded-bl-sm bg-warning-soft" : "rounded-bl-sm bg-muted",
                blocked && "border border-dashed border-destructive/60 bg-danger-soft text-muted-foreground line-through decoration-destructive/40")}>
                {lang === "en" && m.textEn ? m.textEn : m.text}
              </div>
              <div className={cn("mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground", mine && "justify-end")}>
                <span>{tr(`cv.from.${m.from}`)}</span>
                <span>· {fmtTime(m.at)}</span>
                {m.source && <span>· {tr(`cv.src.${m.source.replace("tpl:", "")}`)}</span>}
                {blocked ? <span className="inline-flex items-center gap-0.5 text-destructive"><ShieldOff className="h-3 w-3" />{tr("cv.st.blocked")}</span>
                  : m.status === "read" ? <span className="inline-flex items-center gap-0.5 text-primary"><CheckCheck className="h-3 w-3" />{tr("cv.st.read")}</span>
                  : m.status ? <span className="inline-flex items-center gap-0.5"><Check className="h-3 w-3" />{tr(`cv.st.${m.status}`)}</span> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
