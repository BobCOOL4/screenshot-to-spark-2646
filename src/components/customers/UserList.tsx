import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormDialog } from "@/components/common/FormDialog";
import { StatusTag } from "@/components/common/StatusTag";
import { EmptyState } from "@/components/common/States";
import { fmtTime } from "@/components/common/Records";
import { useSimulate } from "@/components/common/useSimulate";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { OWNERS, REGIONS } from "@/lib/mock/seed";
import type { Customer } from "@/lib/mock/types";
import { allTags, bucketOf, BUCKETS, valueScore, valueTier } from "@/lib/customers";
import { consentSummary, MiniSelect, TagChip, useTagLabel } from "./shared";

const STAGES = ["registered_no_kyc", "kyc_rejected", "kyc_passed_no_deposit", "deposited_no_trade", "active", "dormant"];
const KYC = ["not_submitted", "pending_review", "rejected", "passed"];
const SORTS = ["reg_desc", "reg_asc", "active_desc", "value_desc", "trades_desc"] as const;
const PAGE = 12;
const ALL = "__all";

export function UserList({ bucket, tag, onOpen, onClearPreset }: { bucket?: string | undefined; tag?: string | undefined; onOpen: (id: string) => void; onClearPreset: () => void }) {
  const { tr } = useI18n();
  const { state, today } = useDemoStore();
  const sim = useSimulate();
  const tagLabel = useTagLabel();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<(typeof SORTS)[number]>("reg_desc");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [bulkTag, setBulkTag] = useState("");
  const [bulkOwner, setBulkOwner] = useState("");
  const [creating, setCreating] = useState(false);
  const [nick, setNick] = useState("");
  const [region, setRegion] = useState("SG");

  const fv = (k: string) => f[k] ?? ALL;
  const setFilter = (k: string, v: string) => { setF((p) => ({ ...p, [k]: v })); setPage(1); };
  const tagFilter = tag ?? (fv("tag") === ALL ? undefined : fv("tag"));

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    const list = state.customers.filter((u) =>
      (!n || `${u.id} ${u.maskedName} ${u.region}`.toLowerCase().includes(n)) &&
      (!bucket || bucketOf(u) === bucket) &&
      (fv("stage") === ALL || u.stage === fv("stage")) &&
      (fv("kyc") === ALL || u.kycStatus === fv("kyc")) &&
      (fv("group") === ALL || (fv("group") === "none" ? !u.kycCohort : u.kycCohort && u.experimentGroup === fv("group"))) &&
      (!tagFilter || allTags(u, today).includes(tagFilter)) &&
      (fv("consent") === ALL || consentSummary(u) === fv("consent")) &&
      (fv("value") === ALL || valueTier(u) === fv("value")) &&
      (fv("owner") === ALL || u.owner === fv("owner")) &&
      (fv("follow") === ALL || u.agentFollowUp === fv("follow")) &&
      (fv("region") === ALL || u.region === fv("region")));
    const by: Record<(typeof SORTS)[number], (a: Customer, b: Customer) => number> = {
      reg_desc: (a, b) => b.registeredAt.localeCompare(a.registeredAt),
      reg_asc: (a, b) => a.registeredAt.localeCompare(b.registeredAt),
      active_desc: (a, b) => b.lastLoginAt.localeCompare(a.lastLoginAt),
      value_desc: (a, b) => valueScore(b) - valueScore(a),
      trades_desc: (a, b) => b.tradeCount - a.tradeCount,
    };
    return [...list].sort((a, b) => by[sort](a, b) || a.id.localeCompare(b.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.customers, q, f, sort, bucket, tagFilter, today]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const slice = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const pageAll = slice.length > 0 && slice.every((u) => sel.has(u.id));
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const manualTags = state.tagDefs.filter((x) => !x.auto);
  const ids = [...sel];

  const opt = (vals: string[], key: (v: string) => string, label: string) => [{ value: ALL, label: `${label}: ${tr("common.all")}` }, ...vals.map((v) => ({ value: v, label: tr(key(v)) }))];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("uc.search")} aria-label={tr("uc.search")} className="h-9 pl-8" />
        </div>
        <MiniSelect label={tr("uc.col.stage")} value={fv("stage")} onChange={(v) => setFilter("stage", v)} options={opt(STAGES, (v) => `e.${v}`, tr("uc.col.stage"))} />
        <MiniSelect label={tr("uc.col.kyc")} value={fv("kyc")} onChange={(v) => setFilter("kyc", v)} options={opt(KYC, (v) => `e.${v}`, "KYC")} />
        <MiniSelect label={tr("uc.col.group")} value={fv("group")} onChange={(v) => setFilter("group", v)} options={opt(["treatment", "control", "none"], (v) => (v === "none" ? "uc.d.exp.none" : `e.${v}`), tr("uc.col.group"))} />
        <MiniSelect label={tr("uc.f.tag")} value={tag ?? fv("tag")} onChange={(v) => { if (tag) onClearPreset(); setFilter("tag", v); }}
          options={[{ value: ALL, label: `${tr("uc.f.tag")}: ${tr("common.all")}` }, ...state.tagDefs.map((d) => ({ value: d.id, label: tagLabel(d.id) }))]} />
        <MiniSelect label={tr("uc.f.consent")} value={fv("consent")} onChange={(v) => setFilter("consent", v)} options={opt(["all", "noIm", "noEmail", "partial"], (v) => `uc.consent.${v}`, tr("uc.f.consent"))} />
        <MiniSelect label={tr("uc.f.value")} value={fv("value")} onChange={(v) => setFilter("value", v)} options={opt(["high", "medium", "low"], (v) => `e.${v}`, tr("uc.f.value"))} />
        <MiniSelect label={tr("uc.col.follow")} value={fv("follow")} onChange={(v) => setFilter("follow", v)} options={opt(["none", "following", "handoff", "done"], (v) => `e.${v}`, tr("uc.col.follow"))} />
        <MiniSelect label={tr("uc.col.owner")} value={fv("owner")} onChange={(v) => setFilter("owner", v)} options={[{ value: ALL, label: `${tr("uc.col.owner")}: ${tr("common.all")}` }, ...OWNERS.map((o) => ({ value: o, label: o }))]} />
        <MiniSelect label={tr("uc.col.region")} value={fv("region")} onChange={(v) => setFilter("region", v)} options={[{ value: ALL, label: `${tr("uc.col.region")}: ${tr("common.all")}` }, ...REGIONS.map((o) => ({ value: o, label: o }))]} />
        <MiniSelect label={tr("uc.sort")} value={sort} onChange={(v) => setSort(v as (typeof SORTS)[number])} className="w-44" options={SORTS.map((s) => ({ value: s, label: `${tr("uc.sort")}: ${tr(`uc.sort.${s}`)}` }))} />
        {(Object.values(f).some((v) => v !== ALL) || q || bucket || tag) && (
          <Button variant="ghost" size="sm" onClick={() => { setF({}); setQ(""); onClearPreset(); }}><X className="h-4 w-4" />{tr("uc.clearFilters")}</Button>
        )}
        <Button size="sm" className="ml-auto" onClick={() => setCreating(true)}><Plus className="h-4 w-4" />{tr("uc.create")}</Button>
      </div>

      {(bucket || tag) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {bucket && BUCKETS.includes(bucket as (typeof BUCKETS)[number]) && <StatusTag value="info" tone="info" label={tr("uc.filterBucket", { b: tr(`uc.b.${bucket}`) })} />}
          {tag && <TagChip id={tag} />}
        </div>
      )}

      {sel.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/30 bg-accent/60 px-3 py-2 text-sm">
          <span className="font-medium">{tr("uc.selected", { n: sel.size })}</span>
          <MiniSelect label={tr("uc.f.tag")} value={bulkTag || ALL} onChange={setBulkTag} options={[{ value: ALL, label: tr("uc.f.tag") }, ...manualTags.map((d) => ({ value: d.id, label: tagLabel(d.id) }))]} />
          <Button size="sm" variant="outline" disabled={!bulkTag || bulkTag === ALL} onClick={() => sim({ type: "addTag", customerIds: ids, tagId: bulkTag })}>{tr("uc.bulkAddTag")}</Button>
          <Button size="sm" variant="outline" disabled={!bulkTag || bulkTag === ALL} onClick={() => sim({ type: "removeTag", customerIds: ids, tagId: bulkTag })}>{tr("uc.bulkRemoveTag")}</Button>
          <MiniSelect label={tr("uc.col.owner")} value={bulkOwner || ALL} onChange={setBulkOwner} options={[{ value: ALL, label: tr("uc.col.owner") }, ...OWNERS.map((o) => ({ value: o, label: o }))]} />
          <Button size="sm" variant="outline" disabled={!bulkOwner || bulkOwner === ALL} onClick={() => sim({ type: "assignOwner", customerIds: ids, owner: bulkOwner })}>{tr("uc.bulkOwner")}</Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSel(new Set())}>{tr("uc.clearSel")}</Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"><Checkbox aria-label={tr("uc.selectPage")} checked={pageAll} onCheckedChange={() => setSel((p) => { const n = new Set(p); slice.forEach((u) => (pageAll ? n.delete(u.id) : n.add(u.id))); return n; })} /></TableHead>
              {["id", "nick", "reg", "region", "kyc", "deposit", "trade", "stage", "group", "consent", "follow", "owner", "lastActive", "tags"].map((c) => (
                <TableHead key={c} className="whitespace-nowrap">{tr(`uc.col.${c}`)}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.length === 0 ? (
              <TableRow><TableCell colSpan={15}><EmptyState /></TableCell></TableRow>
            ) : slice.map((u) => (
              <TableRow key={u.id} className="cursor-pointer" onClick={() => onOpen(u.id)} data-state={sel.has(u.id) ? "selected" : undefined}>
                <TableCell onClick={(e) => e.stopPropagation()}><Checkbox aria-label={u.id} checked={sel.has(u.id)} onCheckedChange={() => toggle(u.id)} /></TableCell>
                <TableCell className="font-mono text-xs">{u.id}</TableCell>
                <TableCell className="whitespace-nowrap">{u.maskedName}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{u.registeredAt.slice(0, 10)}</TableCell>
                <TableCell>{u.region}</TableCell>
                <TableCell><StatusTag value={u.kycStatus} /></TableCell>
                <TableCell><StatusTag value={u.depositStatus} /></TableCell>
                <TableCell><StatusTag value={u.firstTradeDone ? "done" : "none"} /></TableCell>
                <TableCell><StatusTag value={u.stage} /></TableCell>
                <TableCell>{u.kycCohort ? <StatusTag value={u.experimentGroup} tone={u.experimentGroup === "treatment" ? "info" : "neutral"} /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                <TableCell className="whitespace-nowrap text-xs">{tr(`uc.consent.${consentSummary(u)}`)}</TableCell>
                <TableCell><StatusTag value={u.agentFollowUp} /></TableCell>
                <TableCell className="whitespace-nowrap text-xs">{u.owner}</TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{fmtTime(u.lastLoginAt)}</TableCell>
                <TableCell><div className="flex max-w-[16rem] flex-wrap gap-1">{allTags(u, today).slice(0, 3).map((x) => <TagChip key={x} id={x} />)}</div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{tr("common.pageOf", { p: cur, n: pages, t: rows.length })}</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" className="h-7" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>{tr("common.prev")}</Button>
          <Button size="sm" variant="outline" className="h-7" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>{tr("common.next")}</Button>
        </div>
      </div>

      <FormDialog open={creating} onOpenChange={setCreating} title={tr("uc.new.title")} description={tr("uc.new.desc")} submitLabel={tr("common.create")}
        onSubmit={() => { sim({ type: "createUser", region, nickname: nick }); setNick(""); setPage(1); setSort("reg_desc"); }}>
        <div className="space-y-1.5"><Label htmlFor="nu-nick">{tr("con.nickname")}</Label><Input id="nu-nick" value={nick} onChange={(e) => setNick(e.target.value)} placeholder="N***x" /></div>
        <div className="space-y-1.5"><Label>{tr("con.region")}</Label>
          <MiniSelect label={tr("con.region")} value={region} onChange={setRegion} className="w-full" options={REGIONS.map((r) => ({ value: r, label: r }))} />
        </div>
      </FormDialog>
    </div>
  );
}
