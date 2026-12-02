import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/deposit-agent")({
  head: () => ({
    meta: [
      { title: "首充与首交 Agent · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 首充与首交 Agent 模块（Demo）" },
      { property: "og:title", content: "首充与首交 Agent · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 首充与首交 Agent 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/deposit-agent" />,
});
