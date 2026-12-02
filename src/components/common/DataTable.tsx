import { useMemo, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState, LoadingState } from "./States";

export interface Column<T> { key: string; header: string; cell: (row: T) => ReactNode; className?: string }
export interface Filter<T> { key: string; label: string; options: { value: string; label: string }[]; get: (row: T) => string }

/** Shared table: text search, multi-filter, pagination, row click, empty/loading/error states. */
export function DataTable<T>({ rows, columns, rowKey, searchText, filters = [], pageSize = 10, onRowClick, toolbar, loading, error, onRetry }: {
  rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; searchText?: (row: T) => string; filters?: Filter<T>[];
  pageSize?: number; onRowClick?: (row: T) => void; toolbar?: ReactNode; loading?: boolean; error?: string; onRetry?: () => void;
}) {
  const { t, tr } = useI18n();
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) =>
      (!needle || !searchText || searchText(r).toLowerCase().includes(needle)) &&
      filters.every((f) => !fv[f.key] || fv[f.key] === "__all" || f.get(r) === fv[f.key]));
  }, [rows, q, fv, filters, searchText]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const slice = filtered.slice((cur - 1) * pageSize, cur * pageSize);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {searchText && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={t("common.search")} className="h-9 pl-8" aria-label={t("common.search")} />
          </div>
        )}
        {filters.map((f) => (
          <Select key={f.key} value={fv[f.key] ?? "__all"} onValueChange={(v) => { setFv((p) => ({ ...p, [f.key]: v })); setPage(1); }}>
            <SelectTrigger className="h-9 w-40" aria-label={f.label}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">{f.label}: {t("common.all")}</SelectItem>
              {f.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        ))}
        {toolbar && <div className="ml-auto flex flex-wrap gap-2">{toolbar}</div>}
      </div>
      {loading ? <LoadingState /> : error ? <ErrorState message={error} {...(onRetry ? { onRetry } : {})} /> : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>{columns.map((c) => <TableHead key={c.key} className={cn("whitespace-nowrap", c.className)}>{c.header}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {slice.length === 0 ? (
                <TableRow><TableCell colSpan={columns.length}><EmptyState /></TableCell></TableRow>
              ) : slice.map((r) => (
                <TableRow key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={onRowClick ? "cursor-pointer" : undefined}>
                  {columns.map((c) => <TableCell key={c.key} className={c.className}>{c.cell(r)}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{tr("common.pageOf", { p: cur, n: pages, t: filtered.length })}</span>
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" className="h-7" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>{t("common.prev")}</Button>
          <Button size="sm" variant="outline" className="h-7" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>{t("common.next")}</Button>
        </div>
      </div>
    </div>
  );
}
