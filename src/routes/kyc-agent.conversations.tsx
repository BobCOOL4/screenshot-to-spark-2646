import { createFileRoute } from "@tanstack/react-router";
import { Conversations } from "@/components/kyc/Conversations";

export const Route = createFileRoute("/kyc-agent/conversations")({
  validateSearch: (s: Record<string, unknown>): { c?: string } => (typeof s["c"] === "string" && s["c"] ? { c: s["c"] } : {}),
  head: () => ({
    meta: [
      { title: "对话与引导记录 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：对话与引导记录（Demo 模拟数据）" },
      { property: "og:title", content: "对话与引导记录 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：对话与引导记录（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConvPage,
});

function ConvPage() {
  const { c } = Route.useSearch();
  return <Conversations selected={c} />;
}
