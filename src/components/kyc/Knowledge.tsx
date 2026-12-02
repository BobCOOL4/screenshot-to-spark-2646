import { useState } from "react";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/components/common/FormDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DetailDrawer } from "@/components/common/DetailDrawer";
import { StatusTag } from "@/components/common/StatusTag";
import { SimMark } from "@/components/common/SimMark";
import { EmptyState } from "@/components/common/States";
import { Field, fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { MiniSelect } from "@/components/customers/shared";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { GuideTemplate, KnowledgeCategory, KnowledgeItem } from "@/lib/mock/types";
import { ALL, Panel } from "./ui";

export const CATS: KnowledgeCategory[] = ["kyc_flow", "id_docs", "address_docs", "reject_reasons", "resubmit", "progress", "pre_deposit", "faq", "compliance_copy"];
type Form = Pick<KnowledgeItem, "title" | "category" | "scenario" | "body" | "lang" | "status"> & { id?: string };

export function Knowledge() {
  const { tr } = useI18n();
  return (
    <Tabs defaultValue="kb">
      <TabsList><TabsTrigger value="kb">{tr("kn.tab.kb")}</TabsTrigger><TabsTrigger value="tpl">{tr("kn.tab.tpl")}</TabsTrigger></TabsList>
      <TabsContent value="kb" className="mt-4"><KbList /></TabsContent>
      <TabsContent value="tpl" className="mt-4"><Templates /></TabsContent>
    </Tabs>
  );
}

function KbList() {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const sim = useSimulate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(ALL);
  const [form, setForm] = useState<Form | null>(null);
  const [view, setView] = useState<string>();
  const rows = state.knowledge.filter((k) => (cat === ALL || k.category === cat) && (!q.trim() || `${k.title} ${k.body} ${k.scenario}`.toLowerCase().includes(q.trim().toLowerCase())));
  const viewing = state.knowledge.find((k) => k.id === view);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((p) => (p ? { ...p, [k]: v } : p));

  return (
    <Panel title={tr("kn.title")} extra={<SimMark />} actions={<Button size="sm" onClick={() => setForm({ title: "", category: "kyc_flow", scenario: "", body: "", lang: "zh", status: "enabled" })}><Plus className="mr-1 h-3.5 w-3.5" />{tr("kn.create")}</Button>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("kn.search")} aria-label={tr("kn.search")} className="h-9 pl-8" />
        </div>
        <MiniSelect className="h-9 w-48" label={tr("kn.cat")} value={cat} onChange={setCat} options={[{ value: ALL, label: `${tr("kn.cat")}: ${tr("common.all")}` }, ...CATS.map((c) => ({ value: c, label: tr(`kc.${c}`) }))]} />
      </div>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader><TableRow>{["title", "cat", "scenario", "lang", "status", "updated", "uses", "actions"].map((k) => <TableHead key={k} className="whitespace-nowrap">{tr(`kn.${k}`)}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={8}><EmptyState /></TableCell></TableRow> : rows.map((k) => (
              <TableRow key={k.id}>
                <TableCell className="min-w-48"><div className="font-medium">{k.title}</div><div className="font-mono text-[11px] text-muted-foreground">{k.id}{k.preset ? "" : ` · ${tr("k.st.custom")}`}</div></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{tr(`kc.${k.category}`)}</TableCell>
                <TableCell className="text-xs">{k.scenario}</TableCell>
                <TableCell className="text-xs">{k.lang === "zh" ? "中文" : "English"}</TableCell>
                <TableCell><Switch checked={k.status === "enabled"} aria-label={tr("kn.status")} onCheckedChange={() => sim({ type: "toggleKnowledge", id: k.id })} /></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{fmtTime(k.updatedAt)}</TableCell>
                <TableCell className="tabular-nums">{k.uses}</TableCell>
                <TableCell>
                  <div className="flex gap-0.5">
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("common.details")} onClick={() => setView(k.id)}><Eye className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={tr("common.edit")} onClick={() => setForm({ id: k.id, title: k.title, category: k.category, scenario: k.scenario, body: k.body, lang: k.lang, status: k.status })}><Pencil className="h-3.5 w-3.5" /></Button>
                    {k.preset ? <Button size="icon" variant="ghost" className="h-7 w-7" disabled title={tr("kn.protect")} aria-label={tr("kn.protect")}><Trash2 className="h-3.5 w-3.5" /></Button>
                      : <ConfirmDialog destructive title={tr("kn.deleteQ")} description={k.title} confirmLabel={tr("common.delete")} onConfirm={() => sim({ type: "deleteKnowledge", id: k.id })}
                          trigger={<Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" aria-label={tr("common.delete")}><Trash2 className="h-3.5 w-3.5" /></Button>} />}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{tr("kn.note")}</p>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={tr(form?.id ? "kn.edit" : "kn.create")} description={tr("kn.formDesc")} submitLabel={tr("common.save")}
        onSubmit={() => { if (!form || !form.title.trim() || !form.body.trim()) return false; sim({ type: "upsertKnowledge", item: form }); return true; }}>
        {form && (
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="kn-title">{tr("kn.title_f")}</Label><Input id="kn-title" value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5"><span className="text-sm font-medium">{tr("kn.cat")}</span><MiniSelect className="h-9 w-full" label={tr("kn.cat")} value={form.category} onChange={(v) => set("category", v as KnowledgeCategory)} options={CATS.map((c) => ({ value: c, label: tr(`kc.${c}`) }))} /></div>
              <div className="grid gap-1.5"><span className="text-sm font-medium">{tr("kn.lang")}</span><MiniSelect className="h-9 w-full" label={tr("kn.lang")} value={form.lang} onChange={(v) => set("lang", v as "zh" | "en")} options={[{ value: "zh", label: "中文" }, { value: "en", label: "English" }]} /></div>
            </div>
            <div className="grid gap-1.5"><Label htmlFor="kn-sc">{tr("kn.scenario")}</Label><Input id="kn-sc" value={form.scenario} onChange={(e) => set("scenario", e.target.value)} /></div>
            <div className="grid gap-1.5"><Label htmlFor="kn-body">{tr("kn.body")}</Label><Textarea id="kn-body" rows={4} value={form.body} onChange={(e) => set("body", e.target.value)} /></div>
            <p className="text-xs text-muted-foreground">{tr("k.st.compliance")}</p>
          </div>
        )}
      </FormDialog>

      <DetailDrawer open={!!viewing} onOpenChange={(o) => !o && setView(undefined)} title={viewing?.title ?? ""} description={viewing?.id}>
        {viewing && (
          <dl>
            <Field label={tr("kn.cat")}>{tr(`kc.${viewing.category}`)}</Field>
            <Field label={tr("kn.scenario")}>{viewing.scenario}</Field>
            <Field label={tr("kn.lang")}>{viewing.lang === "zh" ? "中文" : "English"}</Field>
            <Field label={tr("kn.status")}><StatusTag value={viewing.status === "enabled" ? "running" : "paused"} label={tr(viewing.status === "enabled" ? "k.st.on" : "k.st.off")} /></Field>
            <Field label={tr("kn.uses")}>{viewing.uses}</Field>
            <Field label={tr("kn.updated")}>{fmtTime(viewing.updatedAt)}</Field>
            <Field label={tr("kn.body")}><p className="whitespace-pre-wrap">{viewing.body}</p></Field>
          </dl>
        )}
      </DetailDrawer>
    </Panel>
  );
}

function Templates() {
  const { tr } = useI18n();
  const { state } = useDemoStore();
  const sim = useSimulate();
  const [edit, setEdit] = useState<GuideTemplate | null>(null);
  return (
    <Panel title={tr("tpl.title")} extra={<SimMark />}>
      <div className="grid gap-3 md:grid-cols-2">
        {state.templates.map((t) => (
          <div key={t.id} className="rounded-lg border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="font-medium">{tr(`cv.src.${t.id}`)}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">{tr("tpl.uses", { n: t.uses })}<Button size="sm" variant="ghost" className="h-7" onClick={() => setEdit({ ...t })}><Pencil className="mr-1 h-3.5 w-3.5" />{tr("common.edit")}</Button></div>
            </div>
            <div className="space-y-1.5 text-sm">
              <p><StatusTag value="info" tone="info" label="中文" className="mr-1.5" />{t.zh}</p>
              <p><StatusTag value="info" tone="neutral" label="EN" className="mr-1.5" />{t.en}</p>
            </div>
            <div className="mt-2 text-[11px] text-muted-foreground">{tr("kn.updated")}: {fmtTime(t.updatedAt)}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{tr("k.st.compliance")}</p>
      <FormDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit ? tr(`cv.src.${edit.id}`) : ""} description={tr("tpl.formDesc")} submitLabel={tr("common.save")}
        onSubmit={() => { if (!edit) return false; sim({ type: "upsertTemplate", id: edit.id, zh: edit.zh, en: edit.en }); return true; }}>
        {edit && (
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label htmlFor="tpl-zh">中文</Label><Textarea id="tpl-zh" rows={3} value={edit.zh} onChange={(e) => setEdit({ ...edit, zh: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="tpl-en">English</Label><Textarea id="tpl-en" rows={3} value={edit.en} onChange={(e) => setEdit({ ...edit, en: e.target.value })} /></div>
          </div>
        )}
      </FormDialog>
    </Panel>
  );
}
