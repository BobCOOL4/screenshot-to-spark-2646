import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/decisions")({
  head: () => ({
    meta: [
      { title: "Agent 决策中心 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent Agent 决策中心 模块（Demo）" },
      { property: "og:title", content: "Agent 决策中心 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent Agent 决策中心 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/decisions" />,
});
