import { createFileRoute } from "@tanstack/react-router";
import { TaskPool } from "@/components/kyc/TaskPool";

export const Route = createFileRoute("/kyc-agent/pool")({
  validateSearch: (s: Record<string, unknown>): { status?: string; blocker?: string; intent?: string; range?: string } => {
    const out: { status?: string; blocker?: string; intent?: string; range?: string } = {};
    for (const k of ["status", "blocker", "intent", "range"] as const) { const v = s[k]; if (typeof v === "string" && v) out[k] = v; }
    return out;
  },
  head: () => ({
    meta: [
      { title: "KYC 用户任务池 · KYC 转化 Agent · Lifecycle Agent" },
      { name: "description", content: "KYC 转化 Agent：KYC 用户任务池（Demo 模拟数据）" },
      { property: "og:title", content: "KYC 用户任务池 · KYC 转化 Agent" },
      { property: "og:description", content: "KYC 转化 Agent：KYC 用户任务池（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PoolPage,
});

function PoolPage() {
  const search = Route.useSearch();
  return <TaskPool preset={search} />;
}
