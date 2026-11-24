# 开发强约束清单（2026-11-24 冻结版）· 小华宝 WaldPal

- **项目**：`@xyb-community/waldenstrom-workbench`（小华宝 WaldPal · 华氏巨球蛋白血症工作台）
- **病种**：华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · NCCN #31 / 罕见病 #85）
- **冻结日期**：2026-11-24
- **实证声明**：**0 患者访谈 / 0 临床审核**。本文件满足 `scripts/check-conformance.mjs` 对 `docs/DEV-REQUIREMENTS-<日期>.md` 的强约束审计要求，每条约束均可由命令、自动化测试或浏览器截图直接复算。

---

## 1. 必过命令与可复算判据

1. **临床试验快照一致性（已实测通过）**
   - 命令：`node --disable-warning=ExperimentalWarning scripts/check-trial-snapshot.mjs .`
   - 判据：退出码 0；`research/waldenstrom/` 下 `manifest.json`、`trials.jsonl`、`trials.sqlite`、`SUMMARY.md` SHA-256 全部一致，`records=569/569`，`sourceStatuses=2`（`ctgov-wm` 527 条 + `ctgov-lpl` 571 条 → 去重 571 条 → 排除健康人群/预防性疫苗 2 条 → 入库 **569 条**；其中招募中 49 条、尚未招募 14 条，含中国中心 27 条）。
   - 同步产物：`research/trials-snapshot.json` 必须与快照同日（`2026-11-24`）、同条数（569 条）。

2. **临床试验四段链路与三态匹配合规**
   - 命令：`node scripts/check-trial-chain.mjs .` 与 `node scripts/check-trial-matching.mjs .`
   - 判据：建档（仅已确认字段）→ 检索 → 三态匹配（含第三态“待确认，需核方案原文”不进分母、可对照项 `< 2` 不给百分数、展示「登记字段符合度」与「n / m 项对得上」、声明「这不是入组资格」与「登记状态未核实 · 快照 2026-11-24」）→ 呈现/收藏四段齐全；严禁 `eligible` 判读列与 `suitability`/`适配度`/`入组概率`/`match_score` 命名。

3. **华氏巨球蛋白血症核心业务完整性**
   - **4 组 8 项指标**：血清 IgM（g/L）、血清 M 蛋白（g/L）、血红蛋白 Hb（g/L）、血小板 PLT（×10⁹/L）、β2-微球蛋白（mg/L）、血浆黏滞度（cP）、手足麻木困扰自评（0–10）、视力模糊/黏膜出血自评（0–10）。
   - **基因与分层**：MYD88 L265P、CXCR4（WHIM 样突变）状态字段，以及医生确认的 IPSSWM 分层原话（禁止系统自动算危度）。
   - **治疗主线与专护**：观察等待、泽布替尼/BTKi 长期维持、BR/DRC 免疫化疗、血浆置换；高黏滞风险提示与私密感受严格隔离。

4. **无跨病种残留与零占位符**
   - 命令：`node scripts/check-derivative-leftovers.mjs .` 与 `node scripts/check-placeholder-free.mjs .`
   - 判据：全仓 0 处他病种残留词，0 处未替换模板占位符。

5. **一致性审计与浏览器探针**
   - 命令：`npm run check`、`node scripts/check-conformance.mjs .`、`node scripts/probe-disease-primer.mjs`、`node scripts/probe-page-view.mjs`、`node scripts/verify-desktop-load.mjs`
   - 判据：全部 exit 0；文档集齐备（`AGENTS.md`、`docs/SPEC.md`、`docs/DIFF-MATRIX.md`、`docs/DEV-PLAN.md`、`docs/SCHEMA.md`、`docs/DEV-REQUIREMENTS-2026-11-24.md`）；疾病概要 `?` 整页面板四段齐全且含肿瘤类固定出口句。
