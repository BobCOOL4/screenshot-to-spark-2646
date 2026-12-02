import { createFileRoute } from "@tanstack/react-router";
import { KycLayout } from "@/components/kyc/KycLayout";

export const Route = createFileRoute("/kyc-agent")({
  head: () => ({
    meta: [
      { title: "总览 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：总览（Demo 模拟数据）" },
      { property: "og:title", content: "总览 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：总览（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KycLayout,
});
