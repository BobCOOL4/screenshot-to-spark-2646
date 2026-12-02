import { useState } from "react";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormDialog } from "@/components/common/FormDialog";
import { useSimulate } from "@/components/common/useSimulate";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import type { TagDef } from "@/lib/mock/types";
import { allTags, valueTier } from "@/lib/customers";
import { MiniSelect, Section, TagChip } from "./shared";

const COLORS: TagDef["color"][] = ["blue", "green", "amber", "red", "slate", "violet"];

export function TagsPanel({ onPick }: { onPick: (tag: string) => void }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const [edit, setEdit] = useState<{ id?: string; zh: string; en: string; color: TagDef["color"] } | null>(null);
  const counts = new Map<string, number>();
  for (const u of state.customers) for (const t of allTags(u, today)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tiers = (["high", "medium", "low"] as const).map((k) => ({ k, n: state.customers.filter((u) => valueTier(u) === k).length }));

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Section title={tr("uc.tag.title")} actions={<Button size="sm" onClick={() => setEdit({ zh: "", en: "", color: "blue" })}><Plus className="h-4 w-4" />{tr("uc.tag.new")}</Button>}>
        <p className="mb-3 text-sm text-muted-foreground">{tr("uc.tag.desc")}</p>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>
              <TableHead>{tr("uc.f.tag")}</TableHead><TableHead>{tr("uc.tag.kind")}</TableHead><TableHead>{tr("uc.tag.users")}</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>
              {state.tagDefs.map((d) => (
                <TableRow key={d.id}>
                  <TableCell><TagChip id={d.id} /></TableCell>
                  <TableCell className="text-xs">{d.auto ? <span className="inline-flex items-center gap-1 text-muted-foreground"><Lock className="h-3 w-3" />{tr("uc.tag.auto")}</span> : tr(d.preset ? "uc.tag.manual" : "uc.tag.custom")}</TableCell>
                  <TableCell className="tabular-nums">{counts.get(d.id) ?? 0}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" className="h-7" onClick={() => onPick(d.id)}>{tr("uc.tag.viewUsers")}</Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`${tr("common.edit")} ${d.zh}`} onClick={() => setEdit({ id: d.id, zh: d.zh, en: d.en, color: d.color })}><Pencil className="h-3.5 w-3.5" /></Button>
                      {!d.auto && (
                        <ConfirmDialog destructive title={tr("uc.tag.deleteConfirm", { t: d.zh })} description={tr("uc.tag.deleteDesc", { n: counts.get(d.id) ?? 0 })}
                          confirmLabel={tr("common.delete")} onConfirm={() => sim({ type: "deleteTagDef", id: d.id })}
                          trigger={<Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" aria-label={`${tr("common.delete")} ${d.zh}`}><Trash2 className="h-3.5 w-3.5" /></Button>} />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>
      <Section title={tr("uc.tier.title")}>
        <div className="space-y-3">
          {tiers.map((x) => (
            <div key={x.k}>
              <div className="flex justify-between text-sm"><span>{tr(`e.${x.k}`)}</span><span className="tabular-nums">{x.n}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.n / Math.max(1, state.customers.length)) * 100}%` }} /></div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">{tr("uc.tier.rule")}</p>
        </div>
      </Section>

      <FormDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={tr(edit?.id ? "uc.tag.edit" : "uc.tag.new")}
        onSubmit={() => { if (!edit?.zh.trim()) return false; sim({ type: "upsertTagDef", tag: { ...(edit.id ? { id: edit.id } : {}), zh: edit.zh.trim(), en: edit.en.trim(), color: edit.color } }); return true; }}>
        {edit && (<>
          <div className="space-y-1.5"><Label htmlFor="tg-zh">{tr("uc.tag.nameZh")}</Label><Input id="tg-zh" required value={edit.zh} onChange={(e) => setEdit({ ...edit, zh: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="tg-en">{tr("uc.tag.nameEn")}</Label><Input id="tg-en" value={edit.en} onChange={(e) => setEdit({ ...edit, en: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>{tr("uc.tag.color")}</Label>
            <MiniSelect label={tr("uc.tag.color")} value={edit.color} onChange={(v) => setEdit({ ...edit, color: v as TagDef["color"] })} className="w-full" options={COLORS.map((c) => ({ value: c, label: c }))} />
          </div>
        </>)}
      </FormDialog>
    </div>
  );
}
