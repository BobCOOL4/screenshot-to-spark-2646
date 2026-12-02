import { describe, expect, it } from "vitest";
import { DEMO_TODAY, seedData } from "@/lib/mock/seed";
import { applyAction } from "@/lib/engine";
import { computeMetrics } from "@/lib/store";
import { allTags, bucketOf, lifecycleStats } from "@/lib/customers";

const at = "2026-12-02T09:00:00Z";

describe("user center", () => {
  it("lifecycle steps are computed from user data and move with KYC → deposit → trade", () => {
    let s = seedData();
    const u = s.customers.find((c) => c.stage === "registered_no_kyc")!;
    const before = lifecycleStats(s.customers, DEMO_TODAY);
    expect(before.reduce((n, x) => n + x.count, 0)).toBe(s.customers.length);
    s = applyAction(s, { type: "passKyc", customerId: u.id, at });
    expect(bucketOf(s.customers.find((c) => c.id === u.id)!)).toBe("kyc_passed");
    s = applyAction(s, { type: "deposit", customerId: u.id, at });
    s = applyAction(s, { type: "firstTrade", customerId: u.id, at });
    const nu = s.customers.find((c) => c.id === u.id)!;
    expect(bucketOf(nu)).toBe("first_trade");
    const after = lifecycleStats(s.customers, DEMO_TODAY);
    expect(after.find((x) => x.bucket === "first_trade")!.count).toBe(before.find((x) => x.bucket === "first_trade")!.count + 1);
    expect(computeMetrics(s).firstTrade).toBe(computeMetrics(seedData()).firstTrade + 1);
  });

  it("revoking a channel makes agent tasks on it blocked, with a block record and audit", () => {
    let s = seedData();
    const u = s.customers.find((c) => c.consent.email && c.stage === "registered_no_kyc")!;
    s = applyAction(s, { type: "setConsent", customerId: u.id, channel: "email", granted: false, at });
    expect(s.customers.find((c) => c.id === u.id)!.consent.email).toBe(false);
    expect(s.audit[0]?.action).toBe("setConsent");
    const blocks = s.blocks.length;
    s = applyAction(s, { type: "createTask", customerId: u.id, agent: "kyc", channel: "email", at });
    expect(s.audit[0]?.result).toBe("blocked");
    expect(s.blocks.length).toBe(blocks + 1);
    expect(s.blocks[0]?.ruleId).toBe("R-CONSENT-EMAIL");
    expect(s.customers.find((c) => c.id === u.id)!.timeline.at(-1)?.type).toBe("compliance_block");
  });

  it("rejected user: guide → reply → resubmit → pass updates timeline", () => {
    let s = seedData();
    const u = s.customers.find((c) => c.stage === "kyc_rejected")!;
    s = applyAction(s, { type: "agentGuide", customerId: u.id, channel: "in_app", at });
    expect(s.audit[0]?.result).toBe("success");
    const conv = s.conversations.find((v) => v.customerId === u.id && v.channel === "in_app")!;
    s = applyAction(s, { type: "userReply", conversationId: conv.id, text: "ok", at });
    s = applyAction(s, { type: "resubmitKyc", customerId: u.id, at });
    s = applyAction(s, { type: "passKyc", customerId: u.id, at });
    const nu = s.customers.find((c) => c.id === u.id)!;
    expect(nu.kycStatus).toBe("passed");
    expect(nu.timeline.slice(-4).map((e) => e.type)).toEqual(["agent_touch", "reply", "kyc_resubmit", "kyc_pass"]);
  });

  it("auto tags cannot be attached by hand; manual tags can be added in bulk and deleted", () => {
    let s = seedData();
    const ids = s.customers.slice(0, 3).map((c) => c.id);
    s = applyAction(s, { type: "addTag", customerIds: ids, tagId: "kyc_passed", at });
    expect(s.audit[0]?.result).toBe("failed");
    s = applyAction(s, { type: "upsertTagDef", tag: { zh: "测试", en: "Test", color: "blue" }, at });
    const tag = s.tagDefs.at(-1)!;
    s = applyAction(s, { type: "addTag", customerIds: ids, tagId: tag.id, at });
    expect(s.customers.filter((c) => allTags(c, DEMO_TODAY).includes(tag.id)).length).toBe(3);
    s = applyAction(s, { type: "deleteTagDef", id: tag.id, at });
    expect(s.customers.some((c) => c.tags.includes(tag.id))).toBe(false);
  });

  it("take over moves open tasks to human handling and is audited", () => {
    let s = seedData();
    const u = s.customers.find((c) => c.ops.status === "none" && s.tasks.some((t) => t.customerId === c.id && ["queued", "running"].includes(t.status)))!;
    s = applyAction(s, { type: "assignOwner", customerIds: [u.id], owner: "Ops-Mia", at });
    s = applyAction(s, { type: "takeOver", customerId: u.id, at });
    const nu = s.customers.find((c) => c.id === u.id)!;
    expect(nu.ops.status).toBe("taken");
    expect(nu.owner).toBe("Ops-Mia");
    expect(s.tasks.filter((t) => t.customerId === u.id).every((t) => !["queued", "running"].includes(t.status))).toBe(true);
    expect(s.audit[0]?.action).toBe("takeOver");
    expect(applyAction(s, { type: "takeOver", customerId: u.id, at }).audit[0]?.result).toBe("failed");
  });
});
