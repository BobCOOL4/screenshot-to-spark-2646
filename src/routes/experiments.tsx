import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/experiments")({
  head: () => ({
    meta: [
      { title: "实验与归因平台 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 实验与归因平台 模块（Demo）" },
      { property: "og:title", content: "实验与归因平台 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 实验与归因平台 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/experiments" />,
});
