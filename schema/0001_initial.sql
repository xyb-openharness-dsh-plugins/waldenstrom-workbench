/* 华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · 小华宝 WaldPal · NCCN #31 / 罕见病 #85）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 华氏巨球蛋白血症数据层红线（0 判读列）：
 *   A. 全库不设任何判读类、分期类、评分分级类、线序类、疗效类或入选资格类列名；
 *   B. MYD88 L265P / CXCR4 基因分型与 IPSSWM 仅在 wm_pathology.ipsswm_documented_text 原文照录，严禁系统推算；
 *   C. 血清 IgM、M 蛋白、骨髓比例、血浆黏滞度与血象仅存客观数值与化验单自带参考区间，不作疗效自动判定；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 WM/LPL · MYD88 L265P+ · 观察等待 / 泽布替尼维持）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 观察等待基线或 BTKi/血浆置换启治锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「初诊骨髓确诊与观察等待起点」「泽布替尼（BTKi）启治日」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- igm_burden / hematology_cytopenia / viscosity_prognosis / flare_symptom
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（检验类百分比） / abs（黏滞度与症状绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 贫血 / 血小板减少 / 周围感觉神经病变），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

/* 化验与监测时序：可比组 = care_phase + method + org + unit，不做跨组合并 */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 初诊基线 / 观察等待期 / 血浆置换急降期 / BTKi维持期 / 免疫化疗期 / 长期随访期
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张化验单自带参考下限
  ref_high      REAL,            -- 本张化验单自带参考上限
  method        TEXT,            -- 免疫比浊法 / 血清蛋白电泳SPEP / 血常规五分类 / 毛细管黏滞度法 / 生化速率法 / 自评记录
  org           TEXT,            -- 检验机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、华氏巨球蛋白血症专属临床实体（7） ---------- */

/* 1. 骨髓病理、免疫表型、MYD88 L265P / CXCR4 基因分型与 IPSSWM 原话照录 */
CREATE TABLE IF NOT EXISTS wm_pathology (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date             TEXT,            -- 骨髓活检/基因报告日期
  biopsy_site               TEXT NOT NULL,   -- 如 髂后上棘骨髓穿刺及活检
  histology_text            TEXT NOT NULL,   -- 组织学描述原话（见小淋巴细胞、浆细胞样淋巴细胞及浆细胞弥漫/小梁间浸润）
  bm_infiltration_pct       REAL,            -- 骨髓淋巴浆细胞浸润比例（%）
  myd88_l265p_status        TEXT,            -- mutated / wild_type / not_tested
  cxcr4_status              TEXT,            -- wild_type / nonsense / frameshift / not_tested
  flow_immunophenotype_text TEXT,            -- 流式表型原话（如 CD19+、CD20+、sIgM+、CD5-、CD10-、CD23-）
  kappa_lambda_chain        TEXT,            -- 轻链限制性（IgM-κ / IgM-λ）
  ipsswm_documented_text    TEXT,            -- 病历原话照录 IPSSWM/rIPSSWM（工作台绝不推算）
  cryoglobulin_status       TEXT,            -- positive / negative / not_tested
  cold_agglutinin_status    TEXT,            -- positive / negative / not_tested
  pathology_org             TEXT,
  report_ref                TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER,
  created_on                TEXT
);

/* 2. IgM / M 蛋白电泳与骨髓负荷随访评估记录 */
CREATE TABLE IF NOT EXISTS igm_mprotein_assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on           TEXT NOT NULL,
  timepoint_label       TEXT NOT NULL,   -- baseline / w_and_w / post_tpe / btki_3m / btki_6m / btki_12m / followup
  igm_g_l               REAL,            -- 血清 IgM 定量（g/L）
  m_protein_g_l         REAL,            -- 血清蛋白电泳 M 蛋白定量（g/L）
  ife_type_text         TEXT,            -- 免疫固定电泳原话（如 IgM-κ 型单克隆条带阳性）
  bm_lpl_pct            REAL,            -- 同期骨髓淋巴浆细胞比例（%，未做骨穿则为 NULL）
  spleen_node_text      TEXT,            -- 影像学脾大/淋巴结原话（如 脾肋下 2.0 cm / 腹膜后淋巴结缩小）
  doctor_note_verbatim  TEXT,            -- 血液科病历原话照录（不自动判定深度）
  scan_org              TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER,
  created_on            TEXT
);

/* 3. 观察等待、BTKi（泽布替尼/伊布替尼/奥布替尼）、免疫化疗（BR/DRC）与血浆置换（TPE）历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- watch_wait / btki / tpe / br_chemo / drc_chemo / rituximab_mono / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 观察等待 / 血浆置换 TPE / 泽布替尼 BTKi / BR 方案）
  regimen_text     TEXT,              -- 完整方案原话（如 泽布替尼 160 mg bid 口服维持；血浆置换 2 次）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  tpe_sessions     INTEGER,           -- 血浆置换次数（非 TPE 则为 NULL）
  cycle_count      INTEGER,           -- 免疫化疗周期数（如 BR 4–6 周期）
  igm_flare_note   TEXT,              -- 利妥昔单抗 IgM 骤升（IgM Flare）防范备注
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中 / 观察随访中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 高黏滞综合征与眼底/黏膜出血预警日志 */
CREATE TABLE IF NOT EXISTS hyperviscosity_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  viscosity_cp         REAL,            -- 血浆黏滞度实测（cP，未测则 NULL）
  igm_g_l              REAL,            -- 同期血清 IgM（g/L）
  vision_blur_flag     INTEGER DEFAULT 0, -- 视物模糊/复视/视网膜静脉迂曲（0 否 / 1 是）
  mucosal_bleed_flag   INTEGER DEFAULT 0, -- 鼻衄/牙龈渗血（0 否 / 1 是）
  headache_dizzy_flag  INTEGER DEFAULT 0, -- 头晕/头痛/耳鸣（0 否 / 1 是）
  fundus_exam_text     TEXT,            -- 眼科眼底检查原话（如 视网膜静脉轻度扩张，未见火焰状出血）
  emergency_flag       INTEGER DEFAULT 0, -- 是否触发急诊/血浆置换评估提示（0 否 / 1 是）
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 5. IgM 相关周围神经病变（抗-MAG）、冷球蛋白与冷凝集素随访日志 */
CREATE TABLE IF NOT EXISTS neuropathy_cryo_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  numbness_site        TEXT,            -- 双足底/手指末梢对称性麻木
  neuro_level          INTEGER,         -- 神经与高黏滞综合自评（0–4 离散节点）
  anti_mag_text        TEXT,            -- 抗-MAG 抗体检测原话（阴性 / 阳性滴度 / 未检）
  raynaud_cold_flag    INTEGER DEFAULT 0, -- 遇冷肢端发紫/雷诺现象或冷荨麻疹（0 否 / 1 是）
  cryo_check_text      TEXT,            -- 冷球蛋白/冷凝集素随访原话
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 6. BTK 抑制剂长期安全随访（房颤心律、血压、皮肤瘀斑出血、腹泻） */
CREATE TABLE IF NOT EXISTS btki_cardiac_bleed_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on          TEXT NOT NULL,
  btki_drug_text       TEXT,            -- 泽布替尼 160 mg bid / 伊布替尼 420 mg qd / 未用 BTKi
  afib_palpitation     INTEGER DEFAULT 0, -- 心悸或心电图提示房颤（0 否 / 1 是）
  bp_text              TEXT,            -- 静息血压记录（如 132/80 mmHg）
  bruising_bleed_text  TEXT,            -- 皮肤瘀斑、牙龈渗血或抗凝/抗板合用备注
  ecg_echo_text        TEXT,            -- 心电图/心脏超声原话
  peri_op_hold_note    TEXT,            -- 拔牙/有创操作前与医生确认停药天数备注
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 7. 贫血/血小板减少与感染免疫预防日志 */
CREATE TABLE IF NOT EXISTS infection_cytopenia_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  hb_val               REAL,            -- 血红蛋白（g/L）
  plt_val              REAL,            -- 血小板（×10^9/L）
  anc_val              REAL,            -- 中性粒细胞绝对值（×10^9/L）
  igg_val              REAL,            -- 血清 IgG（g/L，评估低丙种球蛋白）
  temp_max_c           REAL,            -- 当日最高体温（℃）
  prophylaxis_note     TEXT,            -- 乙肝筛查/带状疱疹预防/灭活疫苗随访备注
  emergency_flag       INTEGER DEFAULT 0, -- 是否曾触发 ≥38.0℃ 发热或严重出血急诊提示（0 否 / 1 是）
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / wait_anxiety / btki_burden / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 观察等待不安 / 长期服药经济与依从压力 / 手足麻木影响睡眠 / 照护沟通
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 IgM 变化 / 血浆黏滞度 / BTKi 拔牙停药衍生）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（pct 只在展示层计算） */
CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 骨髓与MYD88基因 / 免疫固定电泳SPEP / 血浆黏滞度与眼底 / 血常规与β2-MG / 治疗随访小结
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_wm_pathology_profile ON wm_pathology(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_igm_assess_profile ON igm_mprotein_assessments(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_hypervisc_profile ON hyperviscosity_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_neuro_cryo_profile ON neuropathy_cryo_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_btki_safety_profile ON btki_cardiac_bleed_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_inf_cytopenia_profile ON infection_cytopenia_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
