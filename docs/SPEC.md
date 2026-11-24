# 项目规格 v0.1 · 小华宝 WaldPal（华氏巨球蛋白血症工作台）

- **状态**：工程规格草案（待真实患者访谈与临床审核后升级为临床确认版）
- **包名与品牌**：`@xyb-community/waldenstrom-workbench` · 小华宝 WaldPal · 华氏巨球蛋白血症工作台
- **病种编号**：华氏巨球蛋白血症（Waldenström Macroglobulinemia / Lymphoplasmacytic Lymphoma, WM/LPL）· NCCN #31 / 国家罕见病目录 #85
- **文档日期**：2026-11-24
- **实证边界声明**：**0 患者访谈 / 0 临床审核**。所有需求与交互假设基于 NCCN / IWWM / WHO 第 5 版 / CSCO 公开权威规范推演，不构成医疗诊断或治疗建议。

---

## 1. 设计者与研究/场景依据

- 详见 [USER-RESEARCH.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/USER-RESEARCH.md)、[SCENARIOS.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/SCENARIOS.md)、[PATIENT-FLOW.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/PATIENT-FLOW.md) 与 [DIFF-MATRIX.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/DIFF-MATRIX.md)。
- **核心边界**：用户需求假设（H1，当前 0 患者访谈）与公开医学规范（E1，当前 0 临床审核）严格分离；绝不将血液科医生的诊断、分期、危险度计算、IgM flare 鉴别或处方决策包装成患者端功能。

---

## 2. 问题、用户与最小闭环

- **目标用户**：华氏巨球蛋白血症（WM/LPL）患者本人与授权家属照护者，覆盖无症状观察等待（Watch & Wait）、BTK 抑制剂（泽布替尼/伊布替尼等）长期维持、免疫化疗（BR/DRC/BDR）与血浆置换（Plasmapheresis）全病程。
- **最小可用闭环**：
  1. 绑定本机资料目录，建档并记录医生确认的 MYD88 L265P / CXCR4 基因分型与 IPSSWM 预后分层原话；
  2. 录入或导入核对 **4 组 8 项核心指标**（血清 IgM、血清 M 蛋白、血红蛋白 Hb、血小板 PLT、β2-微球蛋白、血浆黏滞度、手足麻木困扰自评、视力模糊/黏膜出血自评）；
  3. 录入观察等待、BTKi 维持（含出血/房颤/血压随访）、免疫化疗与血浆置换事件，在「一图秀」同屏查看归一化趋势与治疗节点；
  4. 检索本机华氏巨球蛋白血症真实临床试验快照（**569 条**，快照 `2026-11-24`，已排除健康人群/预防性疫苗），以三态对照与评分方块粗筛并收藏；
  5. 生成「复诊问题清单」并确保「私密感受」严格隔离不混入复诊导出。

---

## 3. 方案与架构决策（ADR）

| 决策点 | 选定方案 | 备选方案及舍弃理由 |
|---|---|---|
| **数据存储** | 本机优先 SQLite + 本地资料目录（零强依赖云端） | 云端多租户数据库（隐私顾虑高、离线不可用） |
| **宿主布局** | `business-first`（工作台占 `0.65`，右侧挂 DSH 原生 AI 面板） | `chat-first`（患者主任务是看指标曲线、填记录与查试验，非纯聊天） |
| **临床试验数据** | 离线版本化快照（`research/waldenstrom/*` + `research/trials-snapshot.json`），经 `check-trial-snapshot.mjs` SHA-256 校验 | 客户端实时请求 ClinicalTrials.gov（离线不可用、响应不稳定、口径不可复算） |
| **疾病概要固定出口句** | 登记选用**肿瘤类出口句**：“以上是文献与指南里列出的手段，按病期与线序排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。” | 非肿瘤慢病出口句（WM/LPL 属 B 细胞惰性淋巴瘤/肿瘤谱系，按病期与线序归类更贴合指南） |

---

## 4. 功能范围（9 大一级菜单 / 26 条叶子路由）

详见 [DIFF-MATRIX.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/DIFF-MATRIX.md) 与 [INTERACTION-DESIGN.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/INTERACTION-DESIGN.md)：
1. **概览首页**（最近 IgM/Hb/PLT 摘要、高黏滞提示、快捷录入）
2. **核心指标**（4 组 8 项指标卡片、单指标趋势明细、化验单导入候选核对）
3. **一图秀与趋势**（多指标归一化同屏曲线 + 治疗节点叠加）
4. **基因与病历档案**（MYD88 L265P、CXCR4、IPSSWM 医生原话、骨髓/电泳档案）
5. **治疗历程**（观察等待、BTKi 维持与不良反应事件、BR/DRC 免疫化疗、血浆置换）
6. **症状与专护**（手足麻木 PRO、高黏滞视力/出血 PRO、日常安全提示）
7. **临床试验**（569 条 WM/LPL 真实快照检索、35 号三态对照 + 评分方块、收藏试验）
8. **复诊与私密**（复诊问题清单、复诊摘要、私密感受独立隔离区）
9. **设置与资料库**（本机资料目录、临床快照状态、大字模式、备份导出）

---

## 5. 数据、外部信息合同与 API 边界

- **领域事实 vs 待核对候选**：手工确认数据写入事实表；自动导入/OCR 解析数据仅落入候选区，经用户核对后方进入事实表与一图秀。
- **外部临床试验信息合同**（详见 [CLINICAL-DATA.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/CLINICAL-DATA.md)）：
  - 来源：ClinicalTrials.gov API v2（`query.cond=Waldenstrom Macroglobulinemia` 527 条 + `Lymphoplasmacytic Lymphoma` 571 条 → 去重 571 条 → 排除健康人群/预防性疫苗 2 条 → 入库 **569 条**）。
  - 快照日期：`2026-11-24`；含活跃招募（招募中/尚未招募）**63 条**、中国（含港澳台）研究中心 **27 条**（活跃招募 8 条）。
  - 核实边界：**采集成功不等于已核实**；全部试验默认标注「登记状态未核实 · 快照 2026-11-24 · 以官方登记页为准」。
  - 三态匹配红线：仅已确认档案字段参与对照；缺失/未写明归入第三态（不进分母）；可对照项 `< 2` 不给百分数；严禁 `eligible` 判读列、`suitability`/`入组概率`/`match_score` 命名；显式声明“这不是入组资格”。

---

## 6. DSH 原生 AI 对话入口与面板

- 全局顶栏提供可见的「AI 对话」开关与疾病概要「?」入口。
- 隐藏/重开原生对话面板不得销毁工作台当前筛选条件、表单草稿或滚动位置。
- `CustomFrame` 形态下支持右侧拖动分隔器（默认 35%，范围 25%–45%）；`split` 形态下遵循宿主布局合同，不另造第二套假分隔器；离线或宿主不支持时优雅降级，不自制聊天窗冒充原生能力。

---

## 7. 数据模型演进与质量门禁

- **演进边界**：数据表结构独立于页面导航；新增指标、修正历史化验来源、插入/跳过治疗阶段均采用增量迁移（只增不改），保留 `revision` 与来源记录。
- **硬性门禁**：`npm run check`、`check-trial-snapshot.mjs`、`check-trial-chain.mjs`、`check-trial-matching.mjs`、`check-derivative-leftovers.mjs`、`check-placeholder-free.mjs`、`check-wording.mjs`、`check-conformance.mjs` 及三套浏览器探针全绿后方可进入打包与 DSH Desktop 装机验证。
- **交付范围**：本阶段覆盖本机开发验证、Git 提交与 DSH Desktop 本机安装验证；未获明确授权前不自动向外部市场仓库发起 PR。
