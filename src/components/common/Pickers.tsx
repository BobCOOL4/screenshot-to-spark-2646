import { useState } from "react";
import { CalendarIcon, Check, ChevronsUpDown } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Searchable user picker over the shared store. */
export function UserPicker({ value, onChange, filter, className }: { value?: string; onChange: (id: string) => void; filter?: (c: { stage: string }) => boolean; className?: string }) {
  const { t, tr } = useI18n();
  const { state } = useDemoStore();
  const [open, setOpen] = useState(false);
  const list = (filter ? state.customers.filter(filter) : state.customers).slice(0, 300);
  const cur = state.customers.find((c) => c.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-label={t("common.selectUser")} className={cn("w-full justify-between font-normal sm:w-72", className)}>
          <span className="truncate">{cur ? `${cur.id} · ${cur.maskedName} · ${tr(`e.${cur.stage}`)}` : t("common.selectUser")}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command>
          <CommandInput placeholder={t("common.search")} />
          <CommandList>
            <CommandEmpty>{t("common.empty")}</CommandEmpty>
            <CommandGroup>
              {list.map((c) => (
                <CommandItem key={c.id} value={`${c.id} ${c.maskedName}`} onSelect={() => { onChange(c.id); setOpen(false); }}>
                  <Check className={cn("h-4 w-4", c.id === value ? "opacity-100" : "opacity-0")} />
                  <span className="font-mono text-xs">{c.id}</span><span className="text-xs text-muted-foreground">{tr(`e.${c.stage}`)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function AgentPicker({ value, onChange }: { value?: string; onChange: (id: string) => void }) {
  const { t } = useI18n();
  const { state } = useDemoStore();
  return (
    <Select value={value ?? ""} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-56" aria-label={t("common.selectAgent")}><SelectValue placeholder={t("common.selectAgent")} /></SelectTrigger>
      <SelectContent>{state.agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export function DateRangePicker({ value, onChange }: { value?: DateRange | undefined; onChange: (r: DateRange | undefined) => void }) {
  const { t } = useI18n();
  const fmt = (d?: Date) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="h-9 justify-start font-normal" aria-label={t("common.dateRange")}>
          <CalendarIcon className="h-4 w-4" />
          {value?.from ? `${fmt(value.from)} — ${fmt(value.to)}` : t("common.dateRange")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar mode="range" selected={value} onSelect={onChange} numberOfMonths={2} />
      </PopoverContent>
    </Popover>
  );
}
