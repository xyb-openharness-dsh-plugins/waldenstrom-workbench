# 小华宝 WaldPal · 华氏巨球蛋白血症工作台

> **定位声明**：面向华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · 小华宝 WaldPal · NCCN #31 / 罕见病 #85 · ICD-10: C88.0）患者与照护者的本机优先病程整理与就诊准备工具。**仅做客观数据整理与复诊准备，绝不作诊断、不推算分期或 IPSSWM 危险度、不推荐处方用药；所有结论与解读归主诊医生。**（当前文档与合成示例均为 `0 患者访谈 · 0 临床审核`。）

---

## 疾病概要

### 1. 定义
华氏巨球蛋白血症（Waldenström Macroglobulinemia, WM）是淋巴浆细胞淋巴瘤（LPL）的罕见惰性 B 细胞亚型，核心特征为骨髓淋巴浆细胞浸润并伴血清单克隆 IgM（M 蛋白）升高，已纳入我国《第二批罕见病目录》（第 85 号）；90% 以上存在 MYD88 L265P 突变，约 30%–40% 伴发 CXCR4（WHIM）突变。本工作台仅客观照录骨髓活检、基因分型与 IPSSWM 病历原话，绝不系统推算。

### 2. 医学资料规范和指南情况
对齐 NCCN #31 华氏巨球蛋白血症/LPL 指南、IWWM 国际共识、血清 IgM 与 SPEP M 蛋白电泳客观记录口径及 NCI CTCAE v5.0 客观分级对照（贫血、血小板减少、周围感觉神经病变等），所有数值解读与方案决策均归主诊医生。

### 3. 目前治疗全景概要
覆盖无症状观察等待（Watch & Wait）、高黏滞综合征急诊血浆置换（TPE）、口服共价 BTK 抑制剂（泽布替尼、伊布替尼、奥布替尼）长期维持及固定疗程免疫化疗（BR、DRC，注意防范利妥昔单抗相关 IgM Flare）；已通过 ClinicalTrials.gov API v2 实采去重 **569 条**华氏巨球蛋白血症/LPL 相关登记研究（`research/waldenstrom/`，快照日期 `2026-11-24`，其中活跃招募 63 条、含中国/港澳台中心 27 条），粗筛严格排除健康人群与预防性疫苗试验（判「硬性条件不满足」`pct: 0`）。

### 4. 发展趋势
面向 4 组 8 项核心指标（`IGM`、`M_PROTEIN`、`HB`、`PLT`、`BETA2M`、`VISCOSITY`、`IGM_FLARE_LDH`、`WM_NEURO_VISCOSITY`［离散节点］）与高黏滞眼底出血预警、抗-MAG 周围神经病变/冷球蛋白、BTKi 房颤与围术期停药确认的长期随访管理，结合私密记录三出口隔离（看板摘要 / 复诊导出 / AI 对话草稿）保护患者隐私。

---

## 界面实渲截图墙（v0.1.0 · 1280×860 @2x）

| 1. 档案 A 看板（无症状观察等待初诊） | 2. 4 组 8 项 194px 定高 3D 翻转指标卡 |
| :---: | :---: |
| ![档案 A 看板](docs/shots/v0.1/01-dashboard-overview.png) | ![3D 翻转指标卡](docs/shots/v0.1/02-metrics-cards-flip.png) |
| 3. 多指标一图秀（曲线 + 泳道 + 离散节点） | 4. 治疗历程与新增治疗事件弹窗 |
| ![病情一图秀](docs/shots/v0.1/03-timeline-chart.png) | ![新增治疗事件](docs/shots/v0.1/04-treatment-dialog.png) |
| 5. 骨髓病理与 MYD88/CXCR4 基因分型 | 6. 专护：高黏滞综合征与眼底出血预警 |
| ![骨髓与基因分型](docs/shots/v0.1/05-wm-pathology-genotype.png) | ![高黏滞预警](docs/shots/v0.1/06-care-hyperviscosity.png) |
| 7. 临床试验三要素与 35 号 `.tc-score` 方块 | 8. 资料库与化验报告原文 |
| ![临床试验对账](docs/shots/v0.1/07-trials-match.png) | ![资料报告](docs/shots/v0.1/08-records-docs.png) |
| 9. 私密记录区（三出口代码级隔离） | 10. `? 疾病概要` 整页浮窗（36 号） |
| ![私密隔离区](docs/shots/v0.1/09-visits-private.png) | ![疾病概要浮窗](docs/shots/v0.1/10-disease-primer.png) |

---

## 开发顺序与架构

- **数据层（`schema/` & `lib/db.mjs`）**：25 张规范化 SQLite 表，0 判读列；`lib/privacy.mjs` 的 `filterPublicRecords()` 负责看板摘要 / 复诊导出 / AI 对话草稿三出口私密隔离；支持 A/B 演示档案（`is_demo=1`）与「＋ 新建档案」（`is_demo=0`）并存。
- **前端工作台（`prototypes/v0.1/` → `public/`）**：9 大一级菜单 × 26 条叶子路由、250px 侧边栏、温润青瓷蓝/深海黛蓝主题、194px 3D 翻转指标卡、全期独立归一化一图秀、治疗事件 `<dialog id="dialog">` 表单真实 POST 落库。
- **DSH 宿主插件（`dsh/` & `src/client.js` → `lib/client.js`）**：`customFrame: true`（业务区 65% / 原生 AI 面板 35%），直接挂载宿主 `conversation` 元素（不使用 `h(conversation)`），`agent-draft` 草稿只填不自动发送。

## 本地验证与打包

```bash
npm test
npm run check
npm run audit
node scripts/probe-waldenstrom-m2.mjs
npm pack
```

感谢小x宝社区与 DataElement 社区。
