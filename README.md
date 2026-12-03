Screenshot To Spark: CEX 智能生命周期 Agent 决策引擎
"Implement exactly the screenshot and nothing else."
从微小的交互卡点（Screenshot），激发高价值的转化火花（Spark）。

🌟 项目概述 (Executive Summary)
Screenshot To Spark 是一款专为中心化交易所（CEX）打造的、部署在用户增长漏斗中后段的 Agent 决策系统。本项目由 Lovable (AI 全栈开发工具) 驱动设计，但它的核心壁垒并非代码本身，而是背后一套经过深度打磨的 “结果导向 Agent 闭环理论”。

当前 CEX 市场前端获客成本（CPA）高企，而存量用户流失严重。我们放弃了传统的“批量群发工具”思路，转而聚焦用户生命周期的两个最痛切入点：

P0：KYC 与首充转化引导（解决流程卡点与信任摩擦）

P1：休眠用户智能召回（解决注意力流失，制造精准回归理由）

本项目不仅是界面原型，更是一个可持续学习的智能干预决策底座。

🧠 核心理论：结果导向的 Agent 闭环 (Core Philosophy)
这是由本项目主创独立设计的底层产品理论框架。我们认为，在金融级别的交互场景中，“个性化不是一个模型能力，而是一个数据基座 + 规则边界 + 学习机制 + 实验度量 的组合工程”。

1. 上下文图谱与决策痕迹 (Context Graph & Decision Traces)
系统不依赖外部爬虫，而是深度读取 CEX 的内部行为序列与账户状态。

决策痕迹记录“发生了什么”（如：用户在 KYC 上传页停留 5 分钟未操作）。

上下文图谱解释“为什么发生”（如：用户卡在地址证明，且历史持仓集中在某特定币种）。系统通过关联这些数据，生成高度定制化的干预策略。

2. 规则前置，学习在后 (Rules First, Learning Second)
在充满合规红线的金融场景，大模型不能拥有最终裁量权。我们采用双轨并行：

确定性规则层：锁死沟通授权、频率上限、内容红线（不承诺收益、不诱导交易）。违规动作在生成阶段即被拦截。

上下文 Bandit 引擎：仅在规则允许的候选动作集中，利用强化学习选择当前预期效果最好的干预策略与文案。

3. 为“持续行为”计费，而非“动作” (RaaS - Result as a Service)
我们接弃传统的 SaaS 订阅或按消息量计费。系统内置了控制组（Control Group）与增量归因引擎，我们的收费模式为：
基础平台费 + 效果费（按真实 KYC 通过数或召回后 30 天交易数）+ 上限保护。
只要系统不产生真实增量，客户就无需支付大额效果费，这倒逼了产品必须对真实业务结果负责。

🚀 两大切入点与业务场景
场景一：KYC 与首充转化引导 (Phase 1)
痛点：大量用户卡在 KYC 材料准备或首充心理门槛。

Spark 的解法：识别状态（注册未 KYC / 驳回待补 / 入金未交易） -> 生成定制化理由（解释驳回原因、安抚情绪、指引通道） -> 高意向转人工。明确不作 KYC/AML 判断，只做辅助引导。

场景二：休眠用户召回 (Phase 2)
痛点：用户 3 个月不活跃，传统邮件召回率极低且易引起反感。

Spark 的解法：读取用户历史交易品种与当前市场波动 -> 生成“基于自身账户上下文”的唤醒理由（如：“您关注的代币近期突破了关键阻力位…”） -> 低打扰渠道优先 -> 验证召回后 30 天持续活跃度。

🛠️ 技术架构与 AI 工具驱动 (Tech Stack & AI Integration)
本项目的敏捷开发与产品设计，深度依赖了 Lovable 这一 AI 全栈生成工具。我们不仅用它完成 UI 构建，更将其作为验证核心产品逻辑的沙盒。

AI 驱动开发流 (AI-Native Workflow)
Lovable 赋能：通过自然语言 Prompt 描述需求，Lovable 自动生成 React/Node.js 代码，并同步至 GitHub 仓库。这种开发方式让我们能将 90% 的精力聚焦于“业务逻辑与 Agent 决策闭环”的验证，而非繁琐的 UI 切图。

数据隐私与 BYOC (Bring Your Own Cloud)：面对 CEX 的严苛合规，系统架构支持“计算在 SaaS 端、结果加密后落客户指定存储”的混合部署方案，确保 PII（个人身份信息）不落地。

💻 本地开发与部署 (Development)
(Want to build the next Spark? You'll need Node.js and npm — install with nvm.)

bash
# 1. Clone 本仓库
git clone <this-repository-url>
cd <repository-name>

# 2. 安装依赖
npm i

# 3. 启动本地开发环境
npm run dev
Live 体验地址: https://screenshot-to-spark-2646.lovable.app

