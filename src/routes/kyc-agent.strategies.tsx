import { createFileRoute } from "@tanstack/react-router";
import { Strategies } from "@/components/kyc/Strategies";

export const Route = createFileRoute("/kyc-agent/strategies")({
  head: () => ({
    meta: [
      { title: "Agent 策略管理 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：Agent 策略管理（Demo 模拟数据）" },
      { property: "og:title", content: "Agent 策略管理 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：Agent 策略管理（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Strategies,
});
