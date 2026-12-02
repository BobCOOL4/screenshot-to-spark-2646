import { Link, useRouterState } from "@tanstack/react-router";
import { Orbit } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, useSidebar,
} from "@/components/ui/sidebar";
import { PhaseBadge } from "@/components/common/PhaseBadge";
import { KYC_SUBNAV, NAV } from "@/lib/nav";
import { useI18n } from "@/lib/i18n";

const GROUPS = ["nav.group.core", "nav.group.agents", "nav.group.platform", "nav.group.system"] as const;

export function AppSidebar() {
  const { t, tr } = useI18n();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Orbit className="h-4.5 w-4.5" />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-sidebar-primary">{t("app.name")}</div>
              <div className="truncate text-[11px] text-sidebar-foreground/70">{t("app.sub")}</div>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {GROUPS.map((g) => (
          <SidebarGroup key={g}>
            <SidebarGroupLabel className="text-sidebar-foreground/50">{t(g)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((n) => n.group === g).map((n) => {
                  const active = n.path === "/" ? path === "/" : path.startsWith(n.path);
                  return (
                    <SidebarMenuItem key={n.path}>
                      <SidebarMenuButton asChild isActive={active} tooltip={t(n.key)}>
                        <Link to={n.path} className="flex items-center gap-2">
                          <n.icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <span className="min-w-0 flex-1 truncate">{t(n.key)}</span>}
                          {!collapsed && <PhaseBadge phase={n.phase} />}
                        </Link>
                      </SidebarMenuButton>
                      {n.path === "/kyc-agent" && active && !collapsed && (
                        <SidebarMenuSub>
                          {KYC_SUBNAV.map((sub) => (
                            <SidebarMenuSubItem key={sub.to}>
                              <SidebarMenuSubButton asChild isActive={path === sub.to || path === `${sub.to}/`}>
                                <Link to={sub.to}>{tr(sub.key)}</Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border text-[11px] text-sidebar-foreground/60">
          <div className="px-2 py-1">v1.0 · Phase 1 Demo</div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
