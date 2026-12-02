import { Button } from "@/components/ui/button";
import { StatusTag } from "@/components/common/StatusTag";
import { EmptyState } from "@/components/common/States";
import { fmtTime } from "@/components/common/Records";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { OWNERS } from "@/lib/mock/seed";
import { opsBuckets, priority, valueTier, type OpsBucket } from "@/lib/customers";
import { Section } from "./shared";

const BUCKETS: OpsBucket[] = ["pending", "high_intent", "await_takeover", "taken", "done"];

export function OpsPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const tagged = state.customers.map((u) => ({ u, b: opsBuckets(state, u), p: priority(state, u) }));
  const history = state.customers.flatMap((u) => u.ops.history.map((h) => ({ ...h, uid: u.id, name: u.maskedName })))
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-5">
        {BUCKETS.map((b) => {
          const list = tagged.filter((x) => x.b.includes(b)).sort((x, y) => x.p.localeCompare(y.p));
          return (
            <Section key={b} title={<span className="flex items-center gap-2">{tr(`uc.ops.b.${b}`)}<span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{list.length}</span></span>}>
              {list.length === 0 ? <EmptyState /> : (
                <ul className="-my-1 max-h-80 divide-y overflow-y-auto" data-testid={`ops-${b}`}>
                  {list.slice(0, 30).map(({ u, p }) => (
                    <li key={u.id}>
                      <button type="button" onClick={() => onOpen(u.id)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5 text-left hover:text-primary">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{u.maskedName} <span className="font-mono text-xs text-muted-foreground">{u.id}</span></span>
                          <span className="block truncate text-xs text-muted-foreground">{u.owner} · {tr(`e.${u.stage}`)} · {tr(`e.${valueTier(u)}`)}</span>
                        </span>
                        <StatusTag value={p} tone={p === "P1" ? "danger" : p === "P2" ? "warning" : "neutral"} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Section title={tr("uc.ops.byOwner")}>
          <ul className="space-y-2 text-sm">
            {OWNERS.map((o) => {
              const mine = tagged.filter((x) => x.u.owner === o);
              return (
                <li key={o} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <span className="font-medium">{o}</span>
                  <span className="text-xs text-muted-foreground">{mine.length} · {tr("uc.ops.b.taken")} {mine.filter((x) => x.b.includes("taken")).length} · {tr("uc.ops.b.await_takeover")} {mine.filter((x) => x.b.includes("await_takeover")).length}</span>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section title={tr("uc.ops.recent")}>
          {history.length === 0 ? <EmptyState /> : (
            <ul className="divide-y">
              {history.map((h) => (
                <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1.5 text-sm">
                  <span className="min-w-0 truncate"><StatusTag value={h.kind} label={tr(`uc.ops.k.${h.kind}`)} tone="info" /> <span className="ml-1">{h.name}</span> <span className="text-muted-foreground">· {h.owner}{["manual_takeover", "handled", "high_value"].includes(h.text) ? "" : ` · ${h.text}`}</span></span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">{fmtTime(h.at)}<Button size="sm" variant="ghost" className="h-6" onClick={() => onOpen(h.uid)}>{tr("uc.ops.open")}</Button></span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
