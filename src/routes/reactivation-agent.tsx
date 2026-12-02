import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/reactivation-agent")({
  head: () => ({
    meta: [
      { title: "休眠召回 Agent · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 休眠召回 Agent 模块（Demo）" },
      { property: "og:title", content: "休眠召回 Agent · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 休眠召回 Agent 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/reactivation-agent" />,
});
