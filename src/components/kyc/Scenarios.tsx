import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Play, RotateCcw, SkipForward } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusTag } from "@/components/common/StatusTag";
import { SimMark } from "@/components/common/SimMark";
import { fmtTime } from "@/components/common/Records";
import { applyAction, type EngineAction } from "@/lib/engine";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { DemoState } from "@/lib/mock/seed";
import type { Customer } from "@/lib/mock/types";
import { kycConvsOf, stalledDays, STALL_DAYS } from "@/lib/kyc";
import { cn } from "@/lib/utils";

type Ctx = { s: DemoState; uid: string; today: Date };
type Step = { key: string; act: (c: Ctx) => EngineAction | null };
type Scenario = { id: string; pick: (s: DemoState, used: Set<string>, today: Date) => string | null; steps: Step[] };

const conv = (c: Ctx) => kycConvsOf(c.s, c.uid).find((v) => v.status !== "closed")?.id ?? "";
const free = (u: Customer, used: Set<string>) => !used.has(u.id) && u.ops.status === "none" && u.agentFollowUp !== "handoff" && u.kycStatus !== "passed";
const identify = (c: Ctx): EngineAction | null => (c.s.customers.find((u) => u.id === c.uid)?.kycIdentifiedAt ? null : { type: "kycIdentify", customerIds: [c.uid] });

export const SCENARIOS: Scenario[] = [
  { id: "s1", pick: () => "__new", steps: [
    { key: "register", act: () => ({ type: "createUser", region: "SG" }) },
    { key: "identify", act: identify },
    { key: "guide", act: (c) => ({ type: "kycGuide", customerIds: [c.uid], channel: "in_app", template: "materials" }) },
    { key: "reply", act: (c) => ({ type: "kycUserReply", conversationId: conv(c), reply: "ask" }) },
    { key: "submit", act: (c) => ({ type: "kycUserSubmit", conversationId: conv(c) }) },
    { key: "pass", act: (c) => ({ type: "passKyc", customerId: c.uid }) },
  ] },
  { id: "s2", pick: (s, used) => s.customers.find((u) => free(u, used) && u.stage === "kyc_rejected" && u.kycStatus === "rejected")?.id ?? null, steps: [
    { key: "identifyReject", act: identify },
    { key: "explain", act: (c) => ({ type: "kycGuide", customerIds: [c.uid], channel: "in_app", template: "reject" }) },
    { key: "replyReject", act: (c) => ({ type: "kycUserReply", conversationId: conv(c), reply: "rejected" }) },
    { key: "resubmit", act: (c) => ({ type: "kycUserSubmit", conversationId: conv(c) }) },
    { key: "pass", act: (c) => ({ type: "passKyc", customerId: c.uid }) },
  ] },
  { id: "s3", pick: (s, used, today) => s.customers.find((u) => free(u, used) && u.stage === "registered_no_kyc" && u.kycStatus === "not_submitted" && !u.tags.includes("kyc_high_intent") && stalledDays(u, today) > STALL_DAYS)?.id ?? null, steps: [
    { key: "detectStall", act: (c) => (c.s.customers.find((u) => u.id === c.uid)?.kycBlocker === "stalled" ? null : { type: "setKycBlocker", customerId: c.uid, blocker: "stalled" }) },
    { key: "recommendF", act: () => null },
    { key: "lowGuide", act: (c) => ({ type: "kycGuide", customerIds: [c.uid], channel: "in_app", template: "interrupt" }) },
    { key: "replyOk", act: (c) => ({ type: "kycUserReply", conversationId: conv(c), reply: "ok" }) },
    { key: "continue", act: (c) => ({ type: "kycUserSubmit", conversationId: conv(c) }) },
  ] },
  { id: "s4", pick: (s, used) => s.customers.find((u) => free(u, used) && u.consent.im)?.id ?? null, steps: [
    { key: "revoke", act: (c) => ({ type: "setConsent", customerId: c.uid, channel: "im", granted: false }) },
    { key: "tryIm", act: (c) => ({ type: "kycGuide", customerIds: [c.uid], channel: "im" }) },
    { key: "blockLog", act: () => null },
    { key: "notSent", act: () => null },
  ] },
  { id: "s5", pick: (s, used) => (s.customers.find((u) => free(u, used) && u.tags.includes("kyc_high_intent")) ?? s.customers.find((u) => free(u, used) && u.kycStatus === "rejected"))?.id ?? null, steps: [
    { key: "detectHigh", act: identify },
    { key: "handoff", act: (c) => ({ type: "kycHandoff", customerId: c.uid }) },
    { key: "assign", act: (c) => ({ type: "assignOwner", customerIds: [c.uid], owner: "Ops-Mia" }) },
    { key: "takeOver", act: (c) => ({ type: "takeOver", customerId: c.uid }) },
    { key: "handled", act: (c) => ({ type: "markHandled", customerId: c.uid }) },
  ] },
];

type Run = { uid?: string; step: number; log: { key: string; result: string; at: string; detail: string }[] };

export function ScenarioDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { tr } = useI18n();
  const { state, dispatch, today } = useDemoStore();
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const [used, setUsed] = useState<Set<string>>(new Set());

  const exec = (sc: Scenario) => {
    const run = runs[sc.id] ?? { step: 0, log: [] };
    let uid = run.uid;
    if (!uid) {
      const p = sc.pick(state, used, today);
      if (!p) { toast.error(tr("sc.noUser")); return; }
      uid = p === "__new" ? undefined : p;
    }
    const step = sc.steps[run.step];
    if (!step) return;
    const a = step.act({ s: state, uid: uid ?? "", today });
    const at = new Date().toISOString();
    let result = "success"; let detail = tr("sc.observe");
    if (a) {
      const next = applyAction(state, { ...a, at });
      const log = next.audit[0];
      result = log?.result ?? "success"; detail = `${tr(`act.${a.type}`)} · ${log?.detail ?? ""}`;
      if (a.type === "createUser") uid = next.customers[0]?.id;
      dispatch({ ...a, at });
    }
    if (uid) setUsed((p) => new Set(p).add(uid!));
    // A step "passes" when it succeeds, or when a block is the expected outcome (scenario 4).
    const expectedBlock = sc.id === "s4" && step.key === "tryIm" && result === "blocked";
    if (result === "success" || expectedBlock) toast.success(`${tr(`sc.${sc.id}.${step.key}`)} · ${tr(expectedBlock ? "sc.blockedOk" : "common.done")}`);
    else toast.error(`${tr(`sc.${sc.id}.${step.key}`)} · ${tr("common.failedOp")}`);
    const ok = result === "success" || expectedBlock;
    setRuns((p) => ({ ...p, [sc.id]: { ...(uid ? { uid } : {}), step: ok ? run.step + 1 : run.step, log: [{ key: step.key, result: expectedBlock ? "blocked" : result, at, detail }, ...run.log] } }));
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader className="px-0">
          <SheetTitle className="flex items-center gap-2">{tr("sc.title")} <SimMark kind="result" /></SheetTitle>
          <SheetDescription>{tr("sc.desc")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 pb-6">
          {SCENARIOS.map((sc, i) => {
            const run = runs[sc.id];
            const done = !!run && run.step >= sc.steps.length;
            const block = run?.uid ? state.blocks.find((b) => b.customerId === run.uid) : undefined;
            return (
              <section key={sc.id} className="rounded-lg border bg-card p-4" data-testid={`scenario-${sc.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{i + 1}. {tr(`sc.${sc.id}.name`)}</h3>
                    <p className="text-xs text-muted-foreground">{tr(`sc.${sc.id}.desc`)}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {!done && <Button size="sm" onClick={() => exec(sc)}>{run ? <><SkipForward className="mr-1 h-3.5 w-3.5" />{tr("sc.next")}</> : <><Play className="mr-1 h-3.5 w-3.5" />{tr("sc.start")}</>}</Button>}
                    {done && <StatusTag value="completed" label={tr("sc.done")} />}
                    <Button size="sm" variant="outline" disabled={!run} onClick={() => setRuns(({ [sc.id]: _r, ...rest }) => rest)}><RotateCcw className="mr-1 h-3.5 w-3.5" />{tr("sc.reset")}</Button>
                  </div>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">{tr("sc.progress", { a: run?.step ?? 0, b: sc.steps.length })}{run?.uid && <> · {tr("sc.user")}: <span className="font-mono text-foreground">{run.uid}</span></>}</div>
                <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">
                  {sc.steps.map((st, k) => {
                    const passed = (run?.step ?? 0) > k; const cur = (run?.step ?? 0) === k && !!run;
                    return (
                      <li key={st.key} className={cn("flex items-center gap-2 rounded-md border px-2 py-1.5 text-sm", passed && "border-success/40 bg-success-soft", cur && "border-primary/50 bg-accent")}>
                        {passed ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <Circle className={cn("h-4 w-4 shrink-0", cur ? "text-primary" : "text-muted-foreground")} />}
                        <span className="min-w-0">{k + 1}. {tr(`sc.${sc.id}.${st.key}`)}</span>
                      </li>
                    );
                  })}
                </ol>
                {sc.id === "s4" && block && (run?.step ?? 0) >= 2 && (
                  <div className="mt-3 rounded-md border border-destructive/30 bg-danger-soft p-2 text-xs"><b>{block.id}</b> · {block.ruleId} · {block.excerpt}</div>
                )}
                {run && run.log.length > 0 && (
                  <details className="mt-3" open={!done}>
                    <summary className="cursor-pointer text-xs font-medium">{tr("sc.log")} ({run.log.length})</summary>
                    <ul className="mt-2 space-y-1">
                      {run.log.map((l, k) => (
                        <li key={k} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                          <span className="text-muted-foreground">{fmtTime(l.at)}</span>
                          <span className="truncate">{tr(`sc.${sc.id}.${l.key}`)} · <span className="text-muted-foreground">{l.detail}</span></span>
                          <StatusTag value={l.result} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </section>
            );
          })}
          <p className="text-xs text-muted-foreground">{tr("sc.note")}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
