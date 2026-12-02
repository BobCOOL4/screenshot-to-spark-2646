import { createFileRoute } from "@tanstack/react-router";
import { Analytics } from "@/components/kyc/Analytics";

export const Route = createFileRoute("/kyc-agent/analytics")({
  head: () => ({
    meta: [
      { title: "转化效果分析 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：转化效果分析（Demo 模拟数据）" },
      { property: "og:title", content: "转化效果分析 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：转化效果分析（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Analytics,
});
