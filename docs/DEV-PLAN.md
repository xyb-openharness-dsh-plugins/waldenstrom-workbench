# 开发与交付计划 · 小华宝 WaldPal（waldenstrom-workbench）

- **项目**：`@xyb-community/waldenstrom-workbench`（小华宝 WaldPal · 华氏巨球蛋白血症工作台）
- **文档日期**：2026-11-24
- **审核声明**：**0 患者访谈 / 0 临床审核**（当前计划面向 M0–M5 工程落地与门禁验收，后续临床审核与患者访谈列为独立里程碑）。

---

## 1. 里程碑拆分与角色分工

| 里程碑 | 负责角色 | 核心产物 | 验收门禁 | 状态 |
|---|---|---|---|---|
| **M0–M1 需求、临床与交互文档** | `wm-analyst` | `docs/SPEC.md`、`docs/DEV-REQUIREMENTS.md`、`docs/DEV-REQUIREMENTS-2026-11-24.md`、`docs/DIFF-MATRIX.md`、`docs/PATIENT-FLOW.md`、`docs/SCENARIOS.md`、`docs/USER-RESEARCH.md`、`docs/INTERACTION-DESIGN.md`、`docs/CLINICAL-DATA.md`、`docs/DEV-PLAN.md` | 无他病种残留词、显式声明 0 患者访谈 / 0 临床审核、满足 `check-conformance.mjs` 文档项 | 进行中 |
| **M4 临床试验真实快照** | `wm-analyst` | `scripts/fetch-waldenstrom-trials-2026.mjs`、`research/waldenstrom/{manifest.json,trials.jsonl,trials.sqlite,SUMMARY.md}`、`research/trials-snapshot.json` | `node scripts/check-trial-snapshot.mjs .` 全绿（实测 **569 条**，排除健康人群/预防性疫苗 2 条） | **已完成** |
| **M2 原型与前端业务实现** | `wm-builder` | `prototypes/v0.2/*`、`public/*`、`src/*`、`lib/*`、`dsh/*`（含 9 大一级菜单、26 条叶子路由、4 组 8 项指标、一图秀、35 号三态试验匹配、疾病概要 `?` 面板） | 语法检查、CSS 类覆盖率、前端文案红线、三态试验匹配闸门、无底本残留 | 待 Builder 推进 |
| **M3 自动化测试与浏览器探针** | `wm-builder` / `wm-verifier` | `test/*.test.mjs`、三套浏览器探针（`probe-disease-primer.mjs`、`probe-page-view.mjs`、`verify-desktop-load.mjs`）、视觉截图对齐 | `npm run check` 全绿、`check-conformance.mjs` 满分、所有探针通过 | 待验证 |
| **M5 打包与 DSH Desktop 装机** | `wm-verifier` | `npm pack` 产物、`check-install.mjs`、`check-placeholder-free.mjs`、DSH Desktop 实机加载验证 | 零占位符、包体结构合规、宿主装机实测可用 | 待发布 |

---

## 2. 文件编辑边界约定（避免多 Agent 冲突）

- **`wm-analyst` 专属范围**：`docs/` 下 M0–M1 原创业务文档、`scripts/fetch-waldenstrom-trials-2026.mjs`、`research/waldenstrom/*`、`research/trials-snapshot.json`。**绝不修改** `prototypes/`、`public/`、`src/`、`lib/`、`dsh/`、`test/`。
- **`wm-builder` 专属范围**：`prototypes/`、`public/`、`src/`、`lib/`、`dsh/`、`test/`、`package.json`、`README.md` 及相关构建/探针配置。
- **衔接契约**：`wm-builder` 直接消费 `research/trials-snapshot.json`（或 `research/waldenstrom/trials.sqlite`）以及 `docs/CLINICAL-DATA.md` 中冻结的 4 组 8 项指标 ID 与 9 大菜单结构。

---

## 3. 风险与回退预案

1. **临床试验快照与前端字段对齐风险**：已在 `research/trials-snapshot.json` 中预置 `markers`、`lineOfTherapy`、`hasChinaSite`、`statusLabel`、`statusNote` 等结构化字段；若前端需要追加衍生字段，可通过重新运行 `scripts/fetch-waldenstrom-trials-2026.mjs` 并重跑 `check-trial-snapshot.mjs` 原子更新。
2. **底本残留风险**：每次合入前必须运行 `node scripts/check-derivative-leftovers.mjs .` 与关键词 grep 检查，确保零跨病种残留。
3. **医学口径越界风险**：上线前由 `check-wording.mjs` 与 `check-trial-matching.mjs` 自动拦截“入组概率/适配度/eligible 判读列”等越界表述，并在后续迭代中引入临床血液科医师审核与真实患者访谈验证。
