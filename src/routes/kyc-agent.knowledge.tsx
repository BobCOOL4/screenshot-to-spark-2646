import { createFileRoute } from "@tanstack/react-router";
import { Knowledge } from "@/components/kyc/Knowledge";

export const Route = createFileRoute("/kyc-agent/knowledge")({
  head: () => ({
    meta: [
      { title: "引导内容与知识库 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：引导内容与知识库（Demo 模拟数据）" },
      { property: "og:title", content: "引导内容与知识库 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：引导内容与知识库（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Knowledge,
});
