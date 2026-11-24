# 开发强约束清单 · 小华宝 WaldPal（waldenstrom-workbench）

- **病种**：华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · NCCN #31 / 罕见病 #85）
- **生效日期**：2026-11-24（同步镜像文件：[DEV-REQUIREMENTS-2026-11-24.md](file:///Users/qinxiaoqiang/Downloads/waldenstrom-workbench/docs/DEV-REQUIREMENTS-2026-11-24.md)）
- **实证声明**：**0 患者访谈 / 0 临床审核**。本清单定义的所有约束均须可被自动化脚本、单测或浏览器探针验证。

---

## 1. 医学合规与文案红线（可脚本复算）

| 编号 | 强约束内容 | 验证手段 |
|---|---|---|
| R1 | 严禁替代医生进行诊断、分期、危险度计算或处方决策；IPSSWM 仅原样记录医生确认原话 | `check-wording.mjs` + 人工审读 |
| R2 | 临床试验匹配必须落实 35 号三态规范：仅已确认字段参与对照、第三态（待确认需核原文）不进分母、可对照项 `< 2` 时 `pct = null`、展示「登记字段符合度」与「n / m 项对得上」及「这不是入组资格」 | `node scripts/check-trial-matching.mjs .` |
| R3 | 严禁出现 `suitability` / `适配度` / `入组概率` / `match_score` 及落库 `eligible` 判读列；所有试验均标注「未核实」与快照日期 `2026-11-24` | `node scripts/check-trial-matching.mjs .` |
| R4 | 疾病概要（`?` 整页面板）四段齐全（定义 / 指南 / 治疗全景 / 发展趋势），唯一源为 `primer-data.js`，`landscape` 末条含肿瘤类固定出口句，`trend` 段仅列带日期/版本的已发生事实、无禁止预测词 | `node scripts/probe-disease-primer.mjs` + `check-conformance.mjs` |
| R5 | 全仓零他病种残留词、零未替换模板占位符 | `node scripts/check-derivative-leftovers.mjs .` + `node scripts/check-placeholder-free.mjs .` |

---

## 2. 业务数据与临床试验快照强约束

| 编号 | 强约束内容 | 验证手段 |
|---|---|---|
| D1 | 完整承载华氏巨球蛋白血症 4 组 8 项核心指标：血清 IgM、血清 M 蛋白、血红蛋白 Hb、血小板 PLT、β2-微球蛋白、血浆黏滞度、手足麻木困扰自评、视力模糊/黏膜出血自评 | 前端指标列表 + 单元测试 |
| D2 | 基因与分型档案必须包含 MYD88 L265P、CXCR4（WHIM 样突变）与医生确认 IPSSWM 原话 | 档案页 + 数据 schema 测试 |
| D3 | 治疗历程必须支持：观察等待、BTKi 长期维持（如泽布替尼等，含出血/房颤/血压随访）、免疫化疗（如 BR/DRC）、血浆置换 | 治疗历程页 + 一图秀叠加验证 |
| D4 | 临床试验快照来自 ClinicalTrials.gov API v2 真实采集（**569 条**，快照 `2026-11-24`，排除健康人群/预防性疫苗 2 条），四件套（`manifest.json`、`trials.jsonl`、`trials.sqlite`、`SUMMARY.md`）SHA-256 与行数 100% 一致 | `node scripts/check-trial-snapshot.mjs .` |
| D5 | 私密感受记录与复诊摘要严格隔离，导出或展示复诊摘要时绝不泄露私密感受内容 | 单元测试 + 交互探针 |

---

## 3. 工程、界面与宿主接入强约束

| 编号 | 强约束内容 | 验证手段 |
|---|---|---|
| E1 | 9 大一级菜单与 26 条叶子路由完整可访问，无死链、无白屏、无未定义 CSS 类 | `check-css-classes.mjs` + `check-frontend-syntax.mjs` + 路由探针 |
| E2 | `public/index.html` 随包发出，`lib/client.js` 通过 `UI_ENTRY` 挂载 iframe，`dsh/index.js` 注册 UI 静态前缀路由 | `check-conformance.mjs` + `check-host-contract.mjs` |
| E3 | `package.json` 的 `scripts.check` 串联语法、单测（`node --test`）、版本一致、schema、文案红线与快照校验（有快照时不得带 `--if-present`） | `npm run check` + `check-conformance.mjs` |
| E4 | 本机优先与离线可用：无网络或无云端凭据时，核心建档、指标趋势、本地试验检索、复诊清单全部正常运行 | `smoke-activate.mjs` + `verify-desktop-load.mjs` |
