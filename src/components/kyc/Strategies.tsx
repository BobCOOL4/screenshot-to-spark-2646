import { useState } from "react";
import { Copy, Eye, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/components/common/FormDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DetailDrawer } from "@/components/common/DetailDrawer";
import { StatusBadge } from "@/components/common/StatusBadge";
import { StatusTag } from "@/components/common/StatusTag";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { Field, fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { Channel, Strategy } from "@/lib/mock/types";
import { strategyStats } from "@/lib/kyc";
import { Panel, pct, useStrategyText } from "./ui";

const CHS: Channel[] = ["in_app", "email", "im"];
type Form = { id: string; name: string; description: string; audience: string; trigger: string; content: string; channels: Channel[]; frequencyLimit: string; maxTouches: string; cooldownHours: string; needsReview: boolean; priority: string; enabled: boolean };
const EMPTY: Form = { id: "", name: "", description: "", audience: "", trigger: "", content: "", channels: ["in_app"], frequencyLimit: "1/24h", maxTouches: "3", cooldownHours: "48", needsReview: false, priority: "7", enabled: true };

export function Strategies() {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const txt = useStrategyText();
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState("");
  const [view, setView] = useState<string>();
  const [tab, setTab] = useState<"detail" | "records">("detail");
  const list = state.strategies.filter((s) => s.agentId === "AG-KYC").sort((a, b) => a.priority - b.priority);
  const stats = strategyStats(state, today);
  const viewing = list.find((s) => s.id === view);

  const openForm = (s?: Strategy) => {
    setErr("");
    setForm(s ? { id: s.id, name: txt(s, "name"), description: txt(s, "description"), audience: txt(s, "audience"), trigger: txt(s, "trigger"), content: txt(s, "content"), channels: [...s.channels],
      frequencyLimit: s.frequencyLimit, maxTouches: String(s.maxTouches ?? 3), cooldownHours: String(s.cooldownHours ?? 48), needsReview: !!s.needsReview, priority: String(s.priority), enabled: s.enabled } : { ...EMPTY });
  };
  const save = () => {
    if (!form) return false;
    if (!form.name.trim() || !form.audience.trim() || !form.trigger.trim() || !form.content.trim() || !form.channels.length) { setErr(tr("k.st.required")); return false; }
    const ex = state.strategies.find((s) => s.id === form.id);
    const { en: _en, ...base } = ex ?? ({} as Partial<Strategy>);
    const st: Strategy = {
      ...base, id: form.id, name: form.name.trim(), agentId: "AG-KYC", audience: form.audience.trim(), trigger: form.trigger.trim(), rationale: form.description.trim(), action: form.content.trim(),
      description: form.description.trim(), content: form.content.trim(), channels: form.channels, frequencyLimit: form.frequencyLimit.trim() || "1/24h",
      maxTouches: Math.max(1, Number(form.maxTouches) || 1), cooldownHours: Math.max(0, Number(form.cooldownHours) || 0), needsReview: form.needsReview,
      priority: Math.max(1, Number(form.priority) || 1), enabled: form.enabled, goal: "kyc_pass", preset: ex?.preset ?? false,
    };
    sim({ type: "upsertStrategy", strategy: st });
    return true;
  };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((p) => (p ? { ...p, [k]: v } : p));

  return (
    <div className="space-y-4">
      <Panel title={tr("k.st.title")} extra={<SimMark />} actions={<Button size="sm" onClick={() => openForm()}><Plus className="mr-1 h-3.5 w-3.5" />{tr("k.st.create")}</Button>}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>{["name", "audience", "channels", "freq", "maxTouches", "cooldown", "review", "priority", "exec", "enabled", "actions"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`k.st.${k}`)}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {list.map((s) => { const x = stats.find((y) => y.key === s.id); return (
                <TableRow key={s.id}>
                  <TableCell className="min-w-56">
                    <div className="font-medium">{txt(s, "name")}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className="font-mono">{s.id}</span><StatusTag value={s.preset ? "info" : "neutral"} tone={s.preset ? "info" : "neutral"} label={tr(s.preset ? "k.st.preset" : "k.st.custom")} /></div>
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-xs">{txt(s, "audience")}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{s.channels.map((c) => tr(`ch.${c}`)).join(" / ")}</TableCell>
                  <TableCell className="text-xs">{s.frequencyLimit}</TableCell>
                  <TableCell className="tabular-nums">{s.maxTouches ?? "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{s.cooldownHours ?? "—"}h</TableCell>
                  <TableCell>{s.needsReview ? <StatusTag value="pending" label={tr("f.yes")} /> : <span className="text-xs text-muted-foreground">{tr("f.no")}</span>}</TableCell>
                  <TableCell className="tabular-nums">{s.priority}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs tabular-nums">{x?.tasks ?? 0} · {pct(x?.rate ?? 0)}</TableCell>
                  <TableCell><Switch checked={s.enabled} aria-label={tr("k.st.enabled")} onCheckedChange={() => sim({ type: "toggleStrategy", id: s.id })} /></TableCell>
                  <TableCell>
                    <div className="flex gap-0.5">
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("k.st.view")} title={tr("k.st.view")} onClick={() => { setTab("detail"); setView(s.id); }}><Eye className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("k.st.records")} title={tr("k.st.records")} onClick={() => { setTab("records"); setView(s.id); }}><ListChecks className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("common.edit")} title={tr("common.edit")} onClick={() => openForm(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("k.st.copy")} title={tr("k.st.copy")} onClick={() => sim({ type: "duplicateStrategy", id: s.id })}><Copy className="h-3.5 w-3.5" /></Button>
                      {s.preset
                        ? <Button size="icon" variant="ghost" className="h-7 w-7" disabled aria-label={tr("k.st.protect")} title={tr("k.st.protect")}><Trash2 className="h-3.5 w-3.5" /></Button>
                        : <ConfirmDialog destructive title={tr("k.st.deleteQ")} description={txt(s, "name")} confirmLabel={tr("common.delete")} onConfirm={() => sim({ type: "deleteStrategy", id: s.id })}
                            trigger={<Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" aria-label={tr("common.delete")} title={tr("common.delete")}><Trash2 className="h-3.5 w-3.5" /></Button>} />}
                    </div>
                  </TableCell>
                </TableRow>
              ); })}
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{tr("k.st.note")}</p>
      </Panel>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={tr(form?.id ? "k.st.editTitle" : "k.st.create")} description={tr("k.st.formDesc")} submitLabel={tr("common.save")} onSubmit={save}>
        {form && (
          <div className="grid max-h-[60vh] gap-3 overflow-y-auto pr-1">
            <div className="grid gap-1.5"><Label htmlFor="st-name">{tr("k.st.name")}</Label><Input id="st-name" value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="grid gap-1.5"><Label htmlFor="st-desc">{tr("k.st.desc")}</Label><Textarea id="st-desc" rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5"><Label htmlFor="st-aud">{tr("k.st.audience")}</Label><Input id="st-aud" value={form.audience} onChange={(e) => set("audience", e.target.value)} /></div>
              <div className="grid gap-1.5"><Label htmlFor="st-trg">{tr("k.st.trigger")}</Label><Input id="st-trg" value={form.trigger} onChange={(e) => set("trigger", e.target.value)} /></div>
            </div>
            <div className="grid gap-1.5"><Label htmlFor="st-content">{tr("k.st.content")}</Label><Textarea id="st-content" rows={2} value={form.content} onChange={(e) => set("content", e.target.value)} /></div>
            <div className="grid gap-1.5">
              <span className="text-sm font-medium">{tr("k.st.channels")}</span>
              <div className="flex flex-wrap gap-4">{CHS.map((c) => (
                <label key={c} className="flex items-center gap-2 text-sm"><Checkbox checked={form.channels.includes(c)} onCheckedChange={(v) => set("channels", v ? [...form.channels, c] : form.channels.filter((x) => x !== c))} />{tr(`ch.${c}`)}</label>
              ))}</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="grid gap-1.5"><Label htmlFor="st-freq">{tr("k.st.freq")}</Label><Input id="st-freq" value={form.frequencyLimit} onChange={(e) => set("frequencyLimit", e.target.value)} /></div>
              <div className="grid gap-1.5"><Label htmlFor="st-max">{tr("k.st.maxTouches")}</Label><Input id="st-max" type="number" min={1} value={form.maxTouches} onChange={(e) => set("maxTouches", e.target.value)} /></div>
              <div className="grid gap-1.5"><Label htmlFor="st-cool">{tr("k.st.cooldownH")}</Label><Input id="st-cool" type="number" min={0} value={form.cooldownHours} onChange={(e) => set("cooldownHours", e.target.value)} /></div>
              <div className="grid gap-1.5"><Label htmlFor="st-pri">{tr("k.st.priority")}</Label><Input id="st-pri" type="number" min={1} value={form.priority} onChange={(e) => set("priority", e.target.value)} /></div>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.needsReview} onCheckedChange={(v) => set("needsReview", v)} />{tr("k.st.review")}</label>
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.enabled} onCheckedChange={(v) => set("enabled", v)} />{tr("k.st.enabled")}</label>
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <p className="text-xs text-muted-foreground">{tr("k.st.compliance")}</p>
          </div>
        )}
      </FormDialog>

      <DetailDrawer open={!!viewing} onOpenChange={(o) => !o && setView(undefined)} title={viewing ? txt(viewing, "name") : ""} description={viewing?.id}
        actions={viewing && <>
          <Button size="sm" variant={tab === "detail" ? "default" : "outline"} onClick={() => setTab("detail")}>{tr("k.st.view")}</Button>
          <Button size="sm" variant={tab === "records" ? "default" : "outline"} onClick={() => setTab("records")}>{tr("k.st.records")}</Button>
          <Button size="sm" variant="outline" onClick={() => openForm(viewing)}><Pencil className="mr-1 h-3.5 w-3.5" />{tr("common.edit")}</Button>
        </>}>
        {viewing && tab === "detail" && (
          <dl>
            <Field label={tr("k.st.desc")}>{txt(viewing, "description")}</Field>
            <Field label={tr("k.st.audience")}>{txt(viewing, "audience")}</Field>
            <Field label={tr("k.st.trigger")}>{txt(viewing, "trigger")}</Field>
            <Field label={tr("k.st.channels")}>{viewing.channels.map((c) => tr(`ch.${c}`)).join(" / ")}</Field>
            <Field label={tr("k.st.content")}>{txt(viewing, "content")}</Field>
            <Field label={tr("k.st.freq")}>{viewing.frequencyLimit}</Field>
            <Field label={tr("k.st.maxTouches")}>{viewing.maxTouches ?? "—"}</Field>
            <Field label={tr("k.st.cooldownH")}>{viewing.cooldownHours ?? "—"}</Field>
            <Field label={tr("k.st.review")}>{viewing.needsReview ? tr("f.yes") : tr("f.no")}</Field>
            <Field label={tr("k.st.priority")}>{viewing.priority}</Field>
            <Field label={tr("k.st.enabled")}><StatusTag value={viewing.enabled ? "running" : "paused"} label={tr(viewing.enabled ? "k.st.on" : "k.st.off")} /></Field>
            <Field label={tr("k.st.type")}>{tr(viewing.preset ? "k.st.preset" : "k.st.custom")}</Field>
          </dl>
        )}
        {viewing && tab === "records" && (() => {
          const ts = state.tasks.filter((t) => t.strategyId === viewing.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          return ts.length === 0 ? <EmptyState /> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>{["task", "user", "channel", "status", "created"].map((k) => <TableHead key={k}>{tr(`k.col.${k}`)}</TableHead>)}</TableRow></TableHeader>
                <TableBody>{ts.slice(0, 40).map((t) => (
                  <TableRow key={t.id}><TableCell className="font-mono text-xs">{t.id}</TableCell><TableCell className="font-mono text-xs">{t.customerId}</TableCell><TableCell className="text-xs">{tr(`ch.${t.channel}`)}</TableCell><TableCell><StatusBadge status={t.status} /></TableCell><TableCell className="whitespace-nowrap text-xs">{fmtTime(t.createdAt)}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
              <p className="mt-2 text-xs text-muted-foreground">{tr("k.st.recordsN", { n: ts.length })}</p>
            </div>
          );
        })()}
      </DetailDrawer>
    </div>
  );
}
