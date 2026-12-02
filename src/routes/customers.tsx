import { createFileRoute } from "@tanstack/react-router";
import { CustomerCenter } from "@/components/customers/CustomerCenter";

type Search = { tab?: string; bucket?: string; tag?: string; u?: string };

export const Route = createFileRoute("/customers")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
    const out: Search = {};
    const tab = str(s["tab"]); if (tab) out.tab = tab;
    const bucket = str(s["bucket"]); if (bucket) out.bucket = bucket;
    const tag = str(s["tag"]); if (tag) out.tag = tag;
    const u = str(s["u"]); if (u) out.u = u;
    return out;
  },
  head: () => ({
    meta: [
      { title: "用户中心 · Lifecycle Agent" },
      { name: "description", content: "Lifecycle Agent 用户中心：用户画像、生命周期、行为时间线、标签与人工运营（Demo）" },
      { property: "og:title", content: "用户中心 · Lifecycle Agent" },
      { property: "og:description", content: "Lifecycle Agent 用户中心（Demo）" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomerCenter,
});
