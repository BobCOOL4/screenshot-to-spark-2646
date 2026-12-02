import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/compliance")({
  head: () => ({
    meta: [
      { title: "合规与规则中心 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 合规与规则中心 模块（Demo）" },
      { property: "og:title", content: "合规与规则中心 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 合规与规则中心 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/compliance" />,
});
