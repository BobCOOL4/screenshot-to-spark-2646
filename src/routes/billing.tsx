import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/billing")({
  head: () => ({
    meta: [
      { title: "效果与计费中心 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 效果与计费中心 模块（Demo）" },
      { property: "og:title", content: "效果与计费中心 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 效果与计费中心 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/billing" />,
});
