import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";
import { DemoConsole } from "@/components/demo/DemoConsole";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "系统设置 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 系统设置 模块（Demo）" },
      { property: "og:title", content: "系统设置 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 系统设置 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <ModulePlaceholder path="/settings" />
      <DemoConsole />
    </div>
  );
}

