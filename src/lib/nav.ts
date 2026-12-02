import {
  LayoutDashboard, Users, IdCard, Wallet, BellRing, BrainCircuit, Send, FlaskConical,
  ShieldCheck, Receipt, Database, Settings, type LucideIcon,
} from "lucide-react";
import type { DictKey } from "./i18n-dict";

export type Phase = "P0" | "P1" | "P2" | "Core" | "Ext" | "Base";
export type NavPath =
  | "/" | "/customers" | "/kyc-agent" | "/deposit-agent" | "/reactivation-agent" | "/decisions"
  | "/channels" | "/experiments" | "/compliance" | "/billing" | "/integrations" | "/settings";

export interface NavItem {
  path: NavPath;
  key: DictKey;
  icon: LucideIcon;
  phase: Phase;
  group: "nav.group.core" | "nav.group.agents" | "nav.group.platform" | "nav.group.system";
  plan: { zh: string[]; en: string[] };
}

export const NAV: NavItem[] = [
  { path: "/", key: "nav.dashboard", icon: LayoutDashboard, phase: "Core", group: "nav.group.core", plan: { zh: [], en: [] } },
  { path: "/customers", key: "nav.customers", icon: Users, phase: "Core", group: "nav.group.core",
    plan: { zh: ["用户列表、搜索、筛选、排序与分页", "六类生命周期分组", "脱敏资料与行为时间线", "Agent 决策与对话记录", "实验分组与最终转化结果"],
            en: ["User list with search, filters, sorting, pagination", "Six lifecycle segments", "Masked profile and behaviour timeline", "Agent decisions and conversations", "Experiment group and final outcome"] } },
  { path: "/kyc-agent", key: "nav.kyc", icon: IdCard, phase: "P0", group: "nav.group.agents",
    plan: { zh: ["用户卡点识别与分层", "Agent 策略配置", "材料准备提醒与驳回原因解释", "补交引导与通过跟踪", "人工运营接管", "引导任务创建、编辑、暂停、恢复"],
            en: ["Blocker detection and segmentation", "Agent strategy config", "Document reminders and rejection explanations", "Resubmission guidance and pass tracking", "Human handoff", "Create, edit, pause, resume tasks"] } },
  { path: "/deposit-agent", key: "nav.deposit", icon: Wallet, phase: "P1", group: "nav.group.agents",
    plan: { zh: ["首充未完成用户识别", "入金通道说明", "首充引导与陪伴", "首交教育", "转化漏斗与任务记录"],
            en: ["Identify users without first deposit", "Deposit channel explainer", "First-deposit guidance", "First-trade education", "Funnel and task log"] } },
  { path: "/reactivation-agent", key: "nav.reactivation", icon: BellRing, phase: "P2", group: "nav.group.agents",
    plan: { zh: ["3—6 / 6—12 / 12+ 个月休眠分层", "历史行为聚合分析", "市场事件匹配与唤醒理由", "渠道授权校验", "30/90 天召回效果"],
            en: ["3–6 / 6–12 / 12+ month dormancy tiers", "Historical behaviour analysis", "Market-event matching and wake-up reasons", "Channel consent checks", "30/90-day reactivation results"] } },
  { path: "/decisions", key: "nav.decisions", icon: BrainCircuit, phase: "Core", group: "nav.group.platform",
    plan: { zh: ["完整决策轨迹：数据输入 → 状态识别 → 卡点分析 → 候选策略 → 选择 → 合规校验 → 执行 → 反馈 → 评估", "推荐理由与被拦截策略", "手动批准或驳回", "模拟 Bandit 策略效果"],
            en: ["Full trace: input → state → blocker → candidates → selection → compliance → execution → feedback → evaluation", "Reasons and blocked strategies", "Manual approve / reject", "Simulated bandit effectiveness"] } },
  { path: "/channels", key: "nav.channels", icon: Send, phase: "Core", group: "nav.group.platform",
    plan: { zh: ["站内信、Email、授权 IM", "模板、任务队列、发送与失败记录", "用户回复与执行效果", "消息编辑器与发送预览"],
            en: ["In-app, email, authorized IM", "Templates, queue, sent and failed logs", "Replies and effectiveness", "Message editor and preview"] } },
  { path: "/experiments", key: "nav.experiments", icon: FlaskConical, phase: "Core", group: "nav.group.platform",
    plan: { zh: ["创建实验与目标", "实验组 / 控制组 / 分流比例 / Holdout", "曝光与转化记录", "增量分析与置信区间", "实验报告"],
            en: ["Create experiments and goals", "Treatment / control / split / holdout", "Exposure and conversion logs", "Incremental analysis and confidence intervals", "Reports"] } },
  { path: "/compliance", key: "nav.compliance", icon: ShieldCheck, phase: "Core", group: "nav.group.platform",
    plan: { zh: ["沟通与渠道授权", "频率限制与静默期", "内容审核：投资建议与收益承诺拦截", "拦截记录与人工审核队列", "操作审计日志"],
            en: ["Communication and channel consent", "Frequency limits and quiet periods", "Content review: advice and return-promise blocking", "Block log and review queue", "Audit log"] } },
  { path: "/billing", key: "nav.billing", icon: Receipt, phase: "Core", group: "nav.group.platform",
    plan: { zh: ["基础平台费与 KYC 效果费", "首充效果费 (P1)、召回效果费 (P2)", "单用户成本上限", "基于实验增量的归因计费", "月度账单、对账报告、CSV 导出"],
            en: ["Platform fee and KYC performance fee", "Deposit fee (P1), reactivation fee (P2)", "Per-user cost cap", "Billing on experiment-attributed increments", "Invoices, reconciliation, CSV export"] } },
  { path: "/integrations", key: "nav.integrations", icon: Database, phase: "Ext", group: "nav.group.platform",
    plan: { zh: ["API 接入展示", "KYC 状态与行为字段映射", "授权渠道接入与知识库", "数据脱敏与删除策略", "BYOC 架构选项（后续扩展）"],
            en: ["API integration", "KYC and behaviour field mapping", "Channel connections and knowledge base", "Masking and deletion policies", "BYOC option (future)"] } },
  { path: "/settings", key: "nav.settings", icon: Settings, phase: "Base", group: "nav.group.system",
    plan: { zh: ["工作空间与组织管理", "角色权限", "操作日志", "通知配置", "中英文切换"],
            en: ["Workspace and organization", "Roles and permissions", "Activity log", "Notifications", "Language switch"] } },
];

export const navByPath = (p: NavPath) => NAV.find((n) => n.path === p)!;

/** KYC agent sub-pages, shown in the sidebar and the module's tab bar. */
export const KYC_SUBNAV = [
  { to: "/kyc-agent", key: "k.nav.overview" },
  { to: "/kyc-agent/pool", key: "k.nav.pool" },
  { to: "/kyc-agent/blockers", key: "k.nav.blockers" },
  { to: "/kyc-agent/strategies", key: "k.nav.strategies" },
  { to: "/kyc-agent/conversations", key: "k.nav.conversations" },
  { to: "/kyc-agent/knowledge", key: "k.nav.knowledge" },
  { to: "/kyc-agent/analytics", key: "k.nav.analytics" },
] as const;
