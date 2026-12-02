import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Building2, Languages, RotateCcw, Search } from "lucide-react";
import { toast } from "sonner";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NAV } from "@/lib/nav";
import { useI18n } from "@/lib/i18n";
import { useDemoStore } from "@/lib/store";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

export function TopBar() {
  const { t, lang, setLang } = useI18n();
  const { state, dispatch } = useDemoStore();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const open = state.issues.filter((i) => !i.resolved);
  const matches = q.trim()
    ? NAV.filter((n) => t(n.key).toLowerCase().includes(q.trim().toLowerCase()))
    : [];

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card/95 px-3 backdrop-blur sm:px-4">
      <SidebarTrigger />
      <div className="relative hidden w-full max-w-sm md:block">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            const first = matches[0];
            if (e.key === "Enter" && first) { navigate({ to: first.path }); setQ(""); }
          }}
          placeholder={t("top.search")}
          className="h-9 bg-muted pl-8"
        />
        {q.trim() && (
          <div className="absolute left-0 right-0 top-10 rounded-md border bg-popover p-1 shadow-md">
            {matches.length === 0 && <div className="px-2 py-1.5 text-sm text-muted-foreground">{t("top.noResults")}</div>}
            {matches.map((m) => (
              <button key={m.path} onClick={() => { navigate({ to: m.path }); setQ(""); }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-accent">
                <m.icon className="h-4 w-4 text-muted-foreground" /> {t(m.key)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        <div className="mr-2 hidden items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground lg:flex">
          <Building2 className="h-3.5 w-3.5" /> {t("top.workspace")}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setLang(lang === "zh" ? "en" : "zh")} aria-label="Switch language">
          <Languages className="h-4 w-4" /> {lang === "zh" ? "EN" : "中文"}
        </Button>
        <ConfirmDialog
          trigger={<Button variant="ghost" size="icon" aria-label={t("demo.reset")} title={t("demo.reset")}><RotateCcw className="h-4 w-4" /></Button>}
          title={t("demo.resetConfirmTitle")} description={t("demo.resetConfirmDesc")} confirmLabel={t("demo.reset")} destructive
          onConfirm={() => { dispatch({ type: "reset" }); toast.success(t("demo.resetDone")); }}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label={t("top.notifications")}>
              <Bell className="h-4 w-4" />
              {open.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>{t("issues.title")} ({open.length})</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {open.length === 0 && <div className="px-2 py-3 text-sm text-muted-foreground">{t("issues.empty")}</div>}
            {open.map((i) => (
              <DropdownMenuItem key={i.id} onSelect={() => navigate({ to: "/" })} className="text-sm">
                {t(i.titleKey as Parameters<typeof t>[0])}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="ml-1 flex items-center gap-2">
          <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary text-xs text-primary-foreground">LW</AvatarFallback></Avatar>
          <div className="hidden leading-tight xl:block">
            <div className="text-sm font-medium">Lin Wei</div>
            <div className="text-[11px] text-muted-foreground">{t("top.role")}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
