import { createFileRoute } from "@tanstack/react-router";
import { Blockers } from "@/components/kyc/Blockers";

export const Route = createFileRoute("/kyc-agent/blockers")({
  head: () => ({
    meta: [
      { title: "卡点识别与用户分层 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：卡点识别与用户分层（Demo 模拟数据）" },
      { property: "og:title", content: "卡点识别与用户分层 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：卡点识别与用户分层（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Blockers,
});
