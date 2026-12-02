import { createFileRoute } from "@tanstack/react-router";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export const Route = createFileRoute("/kyc-agent")({
  head: () => ({
    meta: [
      { title: "KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent KYC 转化 Agent 模块（Demo）" },
      { property: "og:title", content: "KYC 转化 Agent · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent KYC 转化 Agent 模块（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ModulePlaceholder path="/kyc-agent" />,
});
