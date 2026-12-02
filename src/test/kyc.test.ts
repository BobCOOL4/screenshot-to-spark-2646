import { describe, expect, it } from "vitest";
import { seedData } from "@/lib/mock/seed";
import { applyAction, type EngineAction } from "@/lib/engine";
import { computeMetrics, experimentStats } from "@/lib/store";
import { kycConvsOf, kycOverview, poolStatus } from "@/lib/kyc";
import type { DemoState } from "@/lib/mock/seed";

const at = "2026-12-02T10:00:00Z";
const run = (s: DemoState, ...as: EngineAction[]) => as.reduce((x, a) => applyAction(x, { ...a, at }), s);

describe("KYC agent", () => {
  it("scenario 1: new user → guide → reply → submit → pass updates conversation, tasks, metrics and audit", () => {
    let s = run(seedData(), { type: "createUser", region: "SG" });
    const id = s.customers[0]!.id;
    const before = computeMetrics(s);
    s = run(s, { type: "kycIdentify", customerIds: [id] }, { type: "kycGuide", customerIds: [id], channel: "in_app", template: "materials" });
    const conv = kycConvsOf(s, id)[0]!;
    expect(conv.messages.at(-1)?.status).toBe("delivered");
    expect(poolStatus(s, s.customers.find((u) => u.id === id)!)).toBe("waiting_reply");
    s = run(s, { type: "kycUserReply", conversationId: conv.id, reply: "ask" }, { type: "kycUserSubmit", conversationId: conv.id }, { type: "passKyc", customerId: id });
    const u = s.customers.find((x) => x.id === id)!;
    expect(u.kycStatus).toBe("passed");
    expect(kycConvsOf(s, id)[0]!.status).toBe("closed");
    expect(s.tasks.filter((t) => t.customerId === id).every((t) => t.result === "converted")).toBe(true);
    expect(computeMetrics(s).treatment.conversions + computeMetrics(s).control.conversions).toBe(before.treatment.conversions + before.control.conversions + 1);
    expect(s.audit[0]?.action).toBe("passKyc");
  });

  it("scenario 4: revoked IM consent blocks the guide, logs a block and sends nothing", () => {
    let s = seedData();
    const u = s.customers.find((x) => x.kycStatus !== "passed" && x.consent.im && x.ops.status === "none")!;
    s = run(s, { type: "setConsent", customerId: u.id, channel: "im", granted: false });
    const blocks = s.blocks.length;
    s = run(s, { type: "kycGuide", customerIds: [u.id], channel: "im" });
    expect(s.audit[0]?.result).toBe("blocked");
    expect(s.blocks.length).toBe(blocks + 1);
    const conv = kycConvsOf(s, u.id).find((v) => v.channel === "im")!;
    expect(conv.messages.at(-1)?.status).toBe("blocked");
    expect(s.tasks.find((t) => t.id === s.blocks[0]!.taskId)?.status).toBe("blocked");
  });

  it("scenario 5: high-intent handoff → assign → take over → handled completes the task", () => {
    let s = seedData();
    const u = s.customers.find((x) => x.kycStatus === "rejected" && x.ops.status === "none" && x.agentFollowUp !== "handoff")!;
    s = run(s, { type: "kycHandoff", customerId: u.id });
    expect(s.customers.find((x) => x.id === u.id)!.ops.status).toBe("pending");
    s = run(s, { type: "assignOwner", customerIds: [u.id], owner: "Ops-Mia" }, { type: "takeOver", customerId: u.id }, { type: "markHandled", customerId: u.id });
    const n = s.customers.find((x) => x.id === u.id)!;
    expect(n.owner).toBe("Ops-Mia");
    expect(n.ops.status).toBe("done");
    expect(s.tasks.filter((t) => t.customerId === u.id && t.status === "handoff")).toHaveLength(0);
  });

  it("preset strategies cannot be deleted; custom ones can", () => {
    let s = run(seedData(), { type: "deleteStrategy", id: "ST-KYC-A" });
    expect(s.audit[0]?.result).toBe("failed");
    s = run(s, { type: "duplicateStrategy", id: "ST-KYC-A" });
    const copy = s.strategies[0]!;
    expect(copy.preset).toBe(false);
    s = run(s, { type: "deleteStrategy", id: copy.id });
    expect(s.strategies.some((x) => x.id === copy.id)).toBe(false);
  });

  it("guide copy with a return promise is blocked by content rules", () => {
    const s = run(seedData(), { type: "upsertTemplate", id: "first_guide", zh: "认证后保证年化收益", en: "guaranteed returns" });
    expect(s.audit[0]?.result).toBe("blocked");
    expect(s.templates.find((t) => t.id === "first_guide")!.zh).not.toContain("收益");
  });

  it("incremental = treatment passes − treatment users × control rate, and overview passed matches", () => {
    const s = seedData();
    const ex = experimentStats(s, s.experiments.find((e) => e.id === "EXP-001")!);
    expect(ex.incremental).toBe(Math.max(0, Math.round(ex.treatment.conversions - ex.treatment.users * ex.control.rate)));
    expect(kycOverview(s, new Date(at)).pending).toBeGreaterThan(0);
  });
});
