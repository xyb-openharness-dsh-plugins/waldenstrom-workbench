# 华氏巨球蛋白血症（WM / LPL）临床试验快照汇总

- **快照日期**：2026-11-24
- **采集时间（UTC）**：2026-11-24T14:20:47.834Z
- **数据来源**：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）
- **核实声明**：本快照仅做客观登记整理与展示层粗筛对照，**所有登记状态均标为「未核实」，以 ClinicalTrials.gov 官方登记页与研究中心最新公告为准**。

## 1. 检索式与去重口径

| 检索式（query.cond） | source_id | 拉取条数 | 状态 |
|---|---|---:|---|
| `Waldenstrom Macroglobulinemia` | `ctgov-wm` | 527 | ok |
| `Lymphoplasmacytic Lymphoma` | `ctgov-lpl` | 571 | ok |

- 原始合集：1098 条
- 按 NCT 编号去重后：571 条
- 排除健康人群 / 预防性疫苗研究：2 条（明细：{"healthy_volunteers_title":2}）
- **最终入库快照条数**：**569 条**

## 2. 招募状态分布

| 状态 | 中文 | 条数 |
|---|---|---:|
| `COMPLETED` | 已完成 | 333 |
| `TERMINATED` | 已终止 | 80 |
| `RECRUITING` | 招募中 | 49 |
| `ACTIVE_NOT_RECRUITING` | 进行中（停止招募） | 37 |
| `WITHDRAWN` | 已撤回 | 27 |
| `UNKNOWN` | 状态未知 | 25 |
| `NOT_YET_RECRUITING` | 尚未招募 | 14 |
| `NO_LONGER_AVAILABLE` | NO_LONGER_AVAILABLE | 2 |
| `ENROLLING_BY_INVITATION` | 定向邀请招募 | 1 |
| `APPROVED_FOR_MARKETING` | APPROVED_FOR_MARKETING | 1 |

- 正在招募 / 尚未招募合计：**63 条**
- 含中国（含港澳台）研究中心：**27 条**（其中招募中/尚未招募 **8 条**）

## 3. 研究类型与分期分布

- 研究类型：INTERVENTIONAL 521 条；OBSERVATIONAL 45 条；EXPANDED_ACCESS 3 条
- 分期统计（一项研究可跨多期）：PHASE2 280；PHASE1 230；NA 84；PHASE3 33；PHASE4 8；EARLY_PHASE1 6

## 4. 产物清单

- `research/waldenstrom/trials.jsonl`：每行一条标准 JSON 记录（共 569 条）
- `research/waldenstrom/trials.sqlite`：SQLite 只读查询库（含 `trials` 与 `source_statuses` 两表）
- `research/waldenstrom/manifest.json`：SHA-256 校验清单与条数元数据
- `research/waldenstrom/SUMMARY.md`：本汇总文档
- `research/trials-snapshot.json`：面向工作台检索与 35 号三态匹配引擎的轻量快照
