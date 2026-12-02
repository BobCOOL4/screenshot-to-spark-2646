import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/channels")({
  head: () => ({
    meta: [
      { title: "渠道执行中心 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 渠道执行中心 模块（Demo）" },
      { property: "og:title", content: "渠道执行中心 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 渠道执行中心 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/channels" />,
});
