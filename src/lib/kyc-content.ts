// Preset KYC agent content: strategies A–F, knowledge base and guide templates.
// All copy is Demo text. No return promises, false urgency or investment advice.
import type { GuideTemplate, KnowledgeItem, Strategy } from "./mock/types";

const S = (id: string, priority: number, zh: Omit<NonNullable<Strategy["en"]>, never>, en: NonNullable<Strategy["en"]>, x: Partial<Strategy>): Strategy => ({
  id, name: zh.name, agentId: "AG-KYC", audience: zh.audience, trigger: zh.trigger, rationale: zh.description, action: zh.content,
  description: zh.description, content: zh.content, priority, channels: ["in_app", "email"], frequencyLimit: "1/24h",
  maxTouches: 3, cooldownHours: 48, needsReview: false, enabled: true, goal: "kyc_pass", preset: true, en, ...x,
});

export const KYC_STRATEGIES: Strategy[] = [
  S("ST-KYC-A", 5,
    { name: "策略 A：注册未认证用户引导", description: "面向刚注册、尚未开始认证的用户，说明认证作用与准备事项。", audience: "已注册，未开始 KYC", trigger: "注册后 24 小时仍未进入认证页面", content: "首次 KYC 引导模板" },
    { name: "Strategy A: Registered, not started", description: "For new users who have not started verification: explain why and what to prepare.", audience: "Registered, KYC not started", trigger: "24h after sign-up without opening KYC", content: "First KYC guide template" },
    { frequencyLimit: "1/24h", maxTouches: 3, cooldownHours: 24 }),
  S("ST-KYC-B", 3,
    { name: "策略 B：KYC 流程中断引导", description: "已开始认证但中途离开的用户，提示可从断点继续。", audience: "已开始 KYC，未提交", trigger: "进入认证后超过 12 小时未继续", content: "KYC 中断提醒模板" },
    { name: "Strategy B: Flow interrupted", description: "Users who left mid-flow: remind them they can resume where they stopped.", audience: "Started KYC, not submitted", trigger: "No progress 12h after entering KYC", content: "KYC interruption reminder" },
    { frequencyLimit: "1/24h", maxTouches: 2, cooldownHours: 36 }),
  S("ST-KYC-C", 4,
    { name: "策略 C：材料准备引导", description: "用户尚未准备好身份或地址证明，发送材料清单与拍摄要求。", audience: "材料准备困难 / 地址证明不符", trigger: "识别为材料类卡点", content: "材料准备提醒 / 地址证明说明模板" },
    { name: "Strategy C: Document preparation", description: "Users without ID or proof of address ready: send checklist and photo tips.", audience: "Document or address-proof blocker", trigger: "Blocker identified as documents", content: "Materials / address proof templates" },
    { channels: ["in_app", "email", "im"], maxTouches: 3, cooldownHours: 48 }),
  S("ST-KYC-D", 1,
    { name: "策略 D：审核驳回补交引导", description: "审核驳回且允许补交，解释驳回原因并引导补交材料。", audience: "KYC 审核驳回，可补交", trigger: "收到驳回回调后 1 小时", content: "审核驳回解释 / 补交材料提醒模板" },
    { name: "Strategy D: Rejected, resubmit", description: "Rejected but resubmission allowed: explain the reason and guide resubmission.", audience: "KYC rejected, resubmission allowed", trigger: "1h after rejection callback", content: "Rejection explainer / resubmit reminder" },
    { channels: ["in_app", "email", "im"], maxTouches: 3, cooldownHours: 24, needsReview: true }),
  S("ST-KYC-E", 2,
    { name: "策略 E：高意向用户加速引导", description: "多次操作认证仍未通过的高意向用户，优先协助并可转人工。", audience: "多次操作 KYC 未通过", trigger: "7 天内认证操作 ≥ 2 次", content: "材料说明 + 人工协助入口" },
    { name: "Strategy E: High-intent acceleration", description: "High-intent users with repeated attempts: assist first, offer human help.", audience: "Repeated KYC attempts, not passed", trigger: "≥ 2 KYC actions within 7 days", content: "Materials guide + human assistance" },
    { channels: ["in_app", "im"], maxTouches: 4, cooldownHours: 12, needsReview: true }),
  S("ST-KYC-F", 6,
    { name: "策略 F：长时间停滞用户低频提醒", description: "长期停滞且授权有效的用户，以低频、低打扰方式提醒。", audience: "KYC 停滞超过 14 天，授权有效", trigger: "最近 14 天无认证操作", content: "KYC 中断提醒模板（低频）" },
    { name: "Strategy F: Long-stalled, low frequency", description: "Long-stalled users with valid consent: low-frequency, low-disturbance reminder.", audience: "Stalled > 14 days, consent valid", trigger: "No KYC activity in 14 days", content: "Interruption reminder (low frequency)" },
    { channels: ["email", "in_app"], frequencyLimit: "1/7d", maxTouches: 2, cooldownHours: 168 }),
];

export const TEMPLATES: GuideTemplate[] = [
  { id: "first_guide", zh: "您好，完成身份认证（KYC）后即可使用完整账户功能。准备一份有效身份证件，按页面提示上传即可，约需 5 分钟。（Demo）", en: "Hi, completing identity verification (KYC) unlocks full account features. Have a valid ID ready and follow the on-screen steps — about 5 minutes. (Demo)" },
  { id: "interrupt", zh: "我们注意到您的身份认证尚未完成。您可以随时从「账户 › 身份认证」继续，已填写的信息会保留。（Demo）", en: "Your verification isn't finished yet. You can continue any time from Account › Verification; what you entered is saved. (Demo)" },
  { id: "materials", zh: "认证需要：① 有效期内的身份证或护照；② 在光线充足处拍摄，四角完整、无反光。有疑问可直接回复。（Demo）", en: "You'll need: ① a valid ID card or passport; ② a well-lit photo with all four corners visible and no glare. Reply if you have questions. (Demo)" },
  { id: "address", zh: "地址证明可使用近 3 个月内的水电账单、银行对账单或政府信函，需清晰显示姓名与地址。（Demo）", en: "Proof of address can be a utility bill, bank statement or government letter from the last 3 months showing your name and address. (Demo)" },
  { id: "reject", zh: "您的认证未通过，原因：{reason}。按要求调整后即可重新提交，无需重新注册。（Demo）", en: "Your verification was not approved. Reason: {reason}. Adjust and resubmit — no need to register again. (Demo)" },
  { id: "resubmit", zh: "补交入口已开放：进入「身份认证」点击「重新提交」，上传更新后的材料即可。（Demo）", en: "Resubmission is open: go to Verification, tap Resubmit and upload the updated documents. (Demo)" },
  { id: "complete", zh: "您的身份认证已完成，感谢配合。如需了解首次入金方式，可查看帮助中心。（Demo）", en: "Your verification is complete, thank you. See the Help Center for how first deposits work. (Demo)" },
].map((t) => ({ ...t, id: t.id as GuideTemplate["id"], uses: 0, updatedAt: "2026-11-20T08:00:00.000Z" }));

export const REJECT_TEXT: Record<string, { zh: string; en: string }> = {
  blurry_document: { zh: "证件照片不清晰", en: "the document photo is blurry" },
  name_mismatch: { zh: "证件姓名与填写信息不一致", en: "the name does not match the form" },
  expired_document: { zh: "证件已过期", en: "the document has expired" },
  selfie_failed: { zh: "人脸核验未通过", en: "the selfie check did not pass" },
};

/** Simulated user replies used by the conversation tools and scenarios. */
export const USER_REPLIES = {
  ask: { zh: "需要准备哪些材料？", en: "What documents do I need?" },
  ok: { zh: "好的，我现在去准备。", en: "OK, I'll get them ready now." },
  rejected: { zh: "我重新拍了照片，可以再提交吗？", en: "I retook the photo — can I submit again?" },
  later: { zh: "最近比较忙，过几天再弄。", en: "Busy lately, I'll do it in a few days." },
  submit: { zh: "材料已经提交了。", en: "I've submitted the documents." },
  decline: { zh: "暂时不需要帮助，谢谢。", en: "No help needed for now, thanks." },
  human: { zh: "我的情况比较特殊，能找人工帮我看看吗？", en: "My case is unusual — can a person help me?" },
} as const;

const K = (id: string, category: KnowledgeItem["category"], lang: KnowledgeItem["lang"], title: string, scenario: string, body: string, uses: number): KnowledgeItem =>
  ({ id, category, lang, title, scenario, body, uses, status: "enabled", updatedAt: "2026-11-18T08:00:00.000Z", preset: true });

export const KNOWLEDGE: KnowledgeItem[] = [
  K("KB-001", "kyc_flow", "zh", "KYC 认证三步流程", "首次引导", "1. 填写基本信息；2. 上传身份证件；3. 完成人脸核验。审核结果通常在 1 个工作日内通知（Demo）。", 132),
  K("KB-002", "kyc_flow", "en", "KYC in three steps", "First guide", "1. Basic details; 2. Upload ID; 3. Selfie check. Results are usually sent within 1 business day (Demo).", 48),
  K("KB-003", "id_docs", "zh", "可接受的身份证件", "材料准备", "有效期内的身份证、护照或驾照；需原件拍摄，不接受截图或复印件（Demo）。", 96),
  K("KB-004", "id_docs", "zh", "证件拍摄要求", "材料准备", "光线充足、四角完整、无反光无遮挡，文件大小不超过 10MB（Demo）。", 88),
  K("KB-005", "address_docs", "zh", "地址证明材料说明", "地址证明", "近 3 个月内的水电燃气账单、银行对账单或政府信函，需显示姓名和完整地址（Demo）。", 61),
  K("KB-006", "address_docs", "en", "Accepted proof of address", "Address proof", "Utility bill, bank statement or government letter dated within 3 months, showing full name and address (Demo).", 22),
  K("KB-007", "reject_reasons", "zh", "常见驳回原因", "驳回解释", "照片模糊、证件过期、姓名不一致、人脸核验未通过。驳回不影响账户，可按要求补交（Demo）。", 74),
  K("KB-008", "resubmit", "zh", "补交材料流程", "补交引导", "进入「身份认证」→「重新提交」→ 上传新材料 → 等待审核，无需重新注册（Demo）。", 57),
  K("KB-009", "progress", "zh", "如何查询认证进度", "进度查询", "在「账户 › 身份认证」查看当前状态：待提交、审核中、已通过或需补交（Demo）。", 39),
  K("KB-010", "pre_deposit", "zh", "首充前基础说明", "认证完成后", "认证通过后可查看支持的入金方式与到账时间说明；平台不提供任何投资建议（Demo）。", 18),
  K("KB-011", "faq", "zh", "为什么需要身份认证", "信任疑虑", "身份认证是平台履行合规要求、保护账户安全的必要步骤，资料加密存储，仅用于认证（Demo）。", 66),
  K("KB-012", "faq", "en", "Is my data safe?", "Trust concerns", "Verification data is encrypted and used only for compliance checks (Demo).", 14),
  K("KB-013", "compliance_copy", "zh", "合规话术规范", "全部场景", "禁止承诺收益、制造虚假紧迫或提供投资建议；Agent 判断仅为业务辅助，不构成身份或 AML 审核结论（Demo）。", 120),
];
