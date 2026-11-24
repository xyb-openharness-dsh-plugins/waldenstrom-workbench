/* 华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · 小华宝 WaldPal · NCCN #31 / 罕见病 #85）演示数据
 * 全部为虚构合成示例（0 患者访谈 · 0 临床审核），用于交互演示与单元测试；
 * 档案 A（周清和）：无症状冒烟型 WM 观察等待初诊；
 * 档案 B（顾明远）：有症状 WM 血浆置换 TPE + 泽布替尼 BTKi 长期随访。
 */
;(function (global) {
  'use strict'

  var METRIC_GROUPS = [
    { key: 'igm_burden', title: 'IgM 与 M 蛋白负荷' },
    { key: 'hematology_cytopenia', title: '血象与贫血/血小板' },
    { key: 'viscosity_prognosis', title: '黏滞度与负荷标志' },
    { key: 'flare_symptom', title: 'IgM 骤升与神经视力困扰' }
  ]

  var METRIC_DEFS = [
    {
      key: 'IGM', title: '血清免疫球蛋白 M（IgM）', shortTitle: '血清 IgM',
      category: 'igm_burden', catTitle: 'IgM 与 M 蛋白负荷',
      unit: 'g/L', decimals: 1, chartMode: 'curve', changeMode: 'pct',
      color: '#246a82', ctcaeTerm: null,
      refNote: '常规参考 0.4–2.3 g/L；同院同法连续趋势更有参考意义，IgM ≥40 g/L 时需结合黏滞度与眼底症状'
    },
    {
      key: 'M_PROTEIN', title: '血清 M 蛋白（SPEP 定量）', shortTitle: '血清 M 蛋白',
      category: 'igm_burden', catTitle: 'IgM 与 M 蛋白负荷',
      unit: 'g/L', decimals: 1, chartMode: 'curve', changeMode: 'pct',
      color: '#3b89a3', ctcaeTerm: null,
      refNote: '正常血清蛋白电泳无单克隆条带（0 g/L）；电泳与免疫比浊法口径不同，建议分开对照'
    },
    {
      key: 'HB', title: '血红蛋白（Hb）', shortTitle: '血红蛋白 Hb',
      category: 'hematology_cytopenia', catTitle: '血象与贫血/血小板',
      unit: 'g/L', decimals: 0, chartMode: 'curve', changeMode: 'pct',
      color: '#2d7d6b', ctcaeTerm: '贫血',
      refNote: '参考区间 120–165 g/L；Hb ≤100 g/L 常作为医生评估是否启动治疗的客观参考之一'
    },
    {
      key: 'PLT', title: '血小板计数（PLT）', shortTitle: '血小板 PLT',
      category: 'hematology_cytopenia', catTitle: '血象与贫血/血小板',
      unit: '×10⁹/L', decimals: 0, chartMode: 'curve', changeMode: 'pct',
      color: '#4f6b82', ctcaeTerm: '血小板减少',
      refNote: '参考区间 125–350 ×10⁹/L；口服 BTKi 期间如 PLT 下降或出现瘀斑需及时向医生反馈'
    },
    {
      key: 'BETA2M', title: 'β2-微球蛋白（β2-MG）', shortTitle: 'β2-微球蛋白',
      category: 'viscosity_prognosis', catTitle: '黏滞度与负荷标志',
      unit: 'mg/L', decimals: 2, chartMode: 'curve', changeMode: 'pct',
      color: '#6d5aa6', ctcaeTerm: null,
      refNote: '参考区间 0.80–2.20 mg/L；反映肿瘤负荷与肾排泄状态，需结合医生病历原话理解'
    },
    {
      key: 'VISCOSITY', title: '血浆黏滞度', shortTitle: '血浆黏滞度',
      category: 'viscosity_prognosis', catTitle: '黏滞度与负荷标志',
      unit: 'cP', decimals: 1, chartMode: 'curve', changeMode: 'abs',
      color: '#b36b12', ctcaeTerm: null,
      refNote: '正常参考 1.4–1.8 cP；＞4.0 cP 伴视物模糊、鼻衄或头晕时需警惕高黏滞综合征并及时就医'
    },
    {
      key: 'IGM_FLARE_LDH', title: '乳酸脱氢酶（LDH / 骤升监测）', shortTitle: 'LDH / 骤升监测',
      category: 'flare_symptom', catTitle: 'IgM 骤升与神经视力困扰',
      unit: 'U/L', decimals: 0, chartMode: 'curve', changeMode: 'pct',
      color: '#8f5b3c', ctcaeTerm: null,
      refNote: '参考区间 120–250 U/L；辅助监测细胞更新及利妥昔单抗后 IgM 骤升（IgM Flare）期伴随变化'
    },
    {
      key: 'WM_NEURO_VISCOSITY', title: '神经与高黏滞症状自评', shortTitle: '神经视力自评',
      category: 'flare_symptom', catTitle: 'IgM 骤升与神经视力困扰',
      unit: '级', decimals: 0, chartMode: 'discrete_node', changeMode: 'abs',
      color: '#c05621', ctcaeTerm: '周围感觉神经病变 / 视物模糊',
      refNote: '0 无不适 · 1 轻度足底麻木 · 2 中度麻木/偶发头晕 · 3 明显视物模糊或鼻衄 · 4 需急诊评估（仅画离散节点）'
    }
  ]

  var TRIAL_SNAPSHOT_META = {
    snapshotDate: '2026-11-24',
    source: 'ClinicalTrials.gov API v2',
    total: 569,
    recruiting: 63,
    chinaCount: 27,
    honestyNote: '登记状态一律「未核实」；是否可入组需人工核对官方登记页与主诊医生核实；健康人群/预防性疫苗试验已做硬性排除。'
  }

  var TRIAL_SAMPLES = [
    {
      recordId: 'CTGOV:NCT05294731',
      nctId: 'NCT05294731',
      title: 'BTK 靶向蛋白降解剂 BGB-16673 在中国 B 细胞恶性肿瘤（含华氏巨球蛋白血症）患者中的 I/II 期研究',
      fullTitle: 'A Phase 1/2, Open-Label, Dose-Escalation and Expansion Study of the Bruton Tyrosine Kinase-Targeted Protein-Degrader BGB-16673 in Chinese Patients With B-Cell Malignancies',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE1', 'PHASE2'],
      conditions: ['Waldenström Macroglobulinemia', 'B-cell Malignancy', 'Lymphoplasmacytic Lymphoma'],
      interventions: ['BGB-16673 (Tacabrutideg)'],
      countries: ['China'],
      hasChinaSite: true,
      isWmSpecific: true,
      purposeSummary: '评估口服 BTK 蛋白降解剂 BGB-16673 在中国复发/难治 B 细胞肿瘤（含 WM/LPL）患者中的安全性、耐受性与初步抗肿瘤活性。',
      routeSummary: '口服片剂（每日一次，连续给药）',
      regimenSummary: 'BGB-16673 单药剂量递增与扩展；重点核对既往 BTKi 暴露史、骨髓与器官功能入排标准。',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05294731',
      statusNote: 'RECRUITING（登记状态，未核实）',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'CTGOV:NCT07609862',
      nctId: 'NCT07609862',
      title: 'BTK 抑制剂 Rocbrutinib 联合 BCL-2 抑制剂 Lacutoclax 治疗 B 细胞恶性肿瘤（含 WM）的 Ib/II 期多中心研究',
      fullTitle: 'A Phase Ib/II, Open-Label, Multicenter Study to Evaluate the Safety, Tolerability, Pharmacokinetics, and Preliminary Efficacy of BTK Inhibitor Rocbrutinib in Combination With BCL-2 Inhibitor Lacutoclax in Patients With B-Cell Malignancies',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE1', 'PHASE2'],
      conditions: ['Waldenström Macroglobulinemia (WM)', 'Mantle Cell Lymphoma', 'CLL/SLL'],
      interventions: ['Rocbrutinib', 'Lacutoclax'],
      countries: ['China'],
      hasChinaSite: true,
      isWmSpecific: true,
      purposeSummary: '探索无化疗口服双靶向（BTKi + BCL-2i）联合方案在中国 WM 等 B 细胞淋巴瘤中的耐受性与深度缓解潜力。',
      routeSummary: '全口服联合给药（门诊随访）',
      regimenSummary: 'Rocbrutinib 联合 Lacutoclax（含 BCL-2 爬坡监测肿瘤溶解风险）；入排需核对既往治疗史与心律基线。',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT07609862',
      statusNote: 'RECRUITING（登记状态，未核实）',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'CTGOV:NCT04728893',
      nctId: 'NCT04728893',
      title: '非共价 BTK 抑制剂 Nemtabrutinib (MK-1026) 治疗血液系统恶性肿瘤（含华氏巨球蛋白血症）II 期研究',
      fullTitle: 'A Phase 2 Study to Evaluate the Efficacy and Safety of MK-1026 in Participants With Hematologic Malignancies',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Waldenstroms Macroglobulinaemia', 'Hematologic Malignancies', 'B-Cell Lymphoma'],
      interventions: ['Nemtabrutinib (MK-1026)'],
      countries: ['China', 'United States', 'Germany', 'France', 'United Kingdom'],
      hasChinaSite: true,
      isWmSpecific: true,
      purposeSummary: '评估可逆性非共价 BTK 抑制剂 Nemtabrutinib 在复发/难治 WM（含既往共价 BTKi 耐药或不耐受队列）中的疗效与安全性。',
      routeSummary: '口服片剂（每日一次）',
      regimenSummary: 'MK-1026 单药持续治疗至疾病进展或不可耐受；核对既往 BTKi 治疗线数与 C481 突变检测要求。',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04728893',
      statusNote: 'RECRUITING（登记状态，未核实）',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'CTGOV:NCT04840602',
      nctId: 'NCT04840602',
      title: 'NCI 随机 II 期：维奈克拉+利妥昔单抗对比泽布替尼单药或伊布替尼+利妥昔单抗一线治疗初治 WM/LPL',
      fullTitle: 'Testing the Combination of Venetoclax and Rituximab, in Comparison to the Usual Treatment (Ibrutinib Plus Rituximab or Zanubrutinib Alone) for Waldenstrom Macroglobulinemia/Lymphoplasmacytic Lymphoma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Waldenstrom Macroglobulinemia', 'Lymphoplasmacytic Lymphoma'],
      interventions: ['Venetoclax', 'Rituximab', 'Zanubrutinib', 'Ibrutinib'],
      countries: ['United States'],
      hasChinaSite: false,
      isWmSpecific: true,
      purposeSummary: '在初治有症状 WM/LPL 患者中头对头比较固定疗程 BCL-2i+CD20 单抗与标准 BTKi（泽布替尼/伊布替尼）方案。',
      routeSummary: '口服靶向联合或不联合静脉/皮下利妥昔单抗',
      regimenSummary: 'A 组：维奈克拉+利妥昔单抗固定疗程；B 组：泽布替尼单药或伊布替尼+利妥昔单抗；需关注 MYD88/CXCR4 分层。',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04840602',
      statusNote: 'RECRUITING（登记状态，未核实）',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'CTGOV:NCT00923507',
      nctId: 'NCT00923507',
      title: 'NHLBI 观察性队列：华氏巨球蛋白血症（WM/LPL）与单克隆 B 细胞淋巴细胞增多症自然病史长期随访研究',
      fullTitle: 'Natural History Study of Monoclonal B Cell Lymphocytosis (MBL), Chronic Lymphocytic Leukemia/Small Lymphocytic Lymphoma (CLL/SLL), Lymphoplasmacytic Lymphoma (LPL)/Waldenstrom Macroglobulinemia (WM), and Splenic Marginal Zone Lymphoma (SMZL)',
      studyType: '观察性（OBSERVATIONAL）',
      rawStudyType: 'OBSERVATIONAL',
      overallStatus: 'RECRUITING',
      phases: ['NA'],
      conditions: ['Waldenstrom Macroglobulinemia', 'Lymphoplasmacytic Lymphoma'],
      interventions: ['自然病史随访与生物样本登记'],
      countries: ['United States'],
      hasChinaSite: false,
      isWmSpecific: true,
      purposeSummary: '长期追踪无症状观察等待及经治 WM/LPL 患者的临床演变、分子克隆变化与远期结局。',
      routeSummary: '非干预性随访（定期抽血、体检与影像复查）',
      regimenSummary: '不改变临床常规治疗，重点采集 IgM 动力学、基因谱与生活质量随访数据。',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT00923507',
      statusNote: 'RECRUITING（登记状态，未核实）',
      snapshotDate: '2026-11-24'
    }
  ]

  var profiles = [
    {
      id: 'A',
      name: '周清和（示例 A · 无症状观察等待）',
      ageYears: 62,
      tag: '冒烟型 WM/LPL · MYD88 L265P+ / CXCR4 野生型 · 观察等待',
      headline: '体检发现球蛋白升高进一步确诊 WM/LPL，目前无贫血、无高黏滞症状，按血液科原话执行每 3 个月观察等待随访。',
      anchorDate: '2026-02-18',
      anchorLabel: '骨髓确诊与观察等待起点',
      actionPlan: '【医生原话照录】目前为无症状华氏巨球蛋白血症（冒烟型 WM），血红蛋白 128 g/L、血小板正常、无视物模糊及鼻衄等高黏滞表现，暂无需启动抗肿瘤药物治疗；建议每 3 个月复查血常规、血清 IgM/M 蛋白、β2-微球蛋白，如出现明显乏力、反复鼻出血、视物模糊或手足麻木随时提前复诊。',
      isDemo: true,
      pathology: {
        specimenDate: '2026-02-18',
        biopsySite: '右髂后上棘骨髓穿刺涂片及骨髓活检',
        histologyText: '骨髓增生活跃，见小淋巴细胞、浆细胞样淋巴细胞及成熟浆细胞呈小梁间及间质浸润，约占骨髓有核细胞 22%，符合淋巴浆细胞淋巴瘤/华氏巨球蛋白血症（LPL/WM）形态学表现。',
        bmInfiltrationPct: 22,
        myd88Status: 'mutated',
        cxcr4Status: 'wild_type',
        genotypeLabel: 'MYD88 L265P 阳性 / CXCR4 野生型',
        flowImmunophenotypeText: '单克隆 B 细胞表达 CD19+、CD20+、CD22+、sIgM+、κ 轻链限制性表达；CD5-、CD10-、CD23-、CD103-。',
        kappaLambdaChain: 'IgM-κ（Kappa 轻链限制性）',
        ipsswmDocumentedText: '病历原话：无症状冒烟型 WM，暂不启治（未触发 IPSSWM 治疗前分层）',
        cryoglobulinStatus: 'negative',
        coldAgglutininStatus: 'negative',
        pathologyOrg: '示例市血液病中心病理与分子实验室',
        reportRef: 'BM-2026-0218-WM'
      },
      igmAssessments: [
        {
          id: 'igm-a1', assessedOn: '2026-02-18', timepointLabel: '初诊基线',
          igmGL: 24.8, mProteinGL: 18.2, ifeTypeText: '血清免疫固定电泳：IgM-κ 型单克隆条带阳性',
          bmLplPct: 22, spleenNodeText: '腹部超声：肝脾不大，腹膜后未见明显肿大淋巴结',
          doctorNoteVerbatim: '符合无症状 WM/LPL，无高黏滞及贫血指征，进入观察等待（Watch & Wait）。',
          scanOrg: '示例市血液病中心', note: '初诊基线完整留档'
        },
        {
          id: 'igm-a2', assessedOn: '2026-08-20', timepointLabel: '观察 6 个月复查',
          igmGL: 25.6, mProteinGL: 18.9, ifeTypeText: 'IgM-κ 型单克隆条带存在，较基线平稳',
          bmLplPct: null, spleenNodeText: '查体浅表淋巴结及脾脏未触及肿大',
          doctorNoteVerbatim: 'IgM 波动在实验室允许范围内，Hb 稳定，继续每 3 个月观察等待。',
          scanOrg: '示例市血液病中心', note: '免骨穿，仅抽血随访'
        },
        {
          id: 'igm-a3', assessedOn: '2026-11-18', timepointLabel: '观察 9 个月复查',
          igmGL: 26.2, mProteinGL: 19.4, ifeTypeText: 'IgM-κ 型单克隆条带平稳',
          bmLplPct: null, spleenNodeText: '无盗汗、发热或体重下降，眼底检查未见静脉迂曲',
          doctorNoteVerbatim: '病情平稳，继续观察等待；告知高黏滞及贫血预警症状。',
          scanOrg: '示例市血液病中心', note: '下次复查预约 2027-02'
        }
      ],
      treatments: [
        {
          id: 'tr-a1', courseKind: 'watch_wait', title: '观察等待（Watch & Wait）',
          regimenText: '每 3 个月复查血常规、血清 IgM、SPEP M 蛋白、β2-MG 及症状自评；无药物干预',
          startDate: '2026-02-18', endDate: null, tpeSessions: null, cycleCount: null,
          igmFlareNote: '未用利妥昔单抗，无 IgM 骤升风险',
          statusText: '观察随访中', org: '示例市血液病中心', note: '无症状冒烟型标准管理路径'
        }
      ],
      labs: [
        { id: 'la-1', metricKey: 'IGM', date: '2026-02-18', carePhase: '初诊基线', value: 24.8, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '基线定量' },
        { id: 'la-2', metricKey: 'IGM', date: '2026-05-20', carePhase: '观察等待期', value: 25.1, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A2', private: false, note: '3 月复查平稳' },
        { id: 'la-3', metricKey: 'IGM', date: '2026-08-20', carePhase: '观察等待期', value: 25.6, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '6 月复查平稳' },
        { id: 'la-4', metricKey: 'IGM', date: '2026-11-18', carePhase: '观察等待期', value: 26.2, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '9 月复查平稳' },

        { id: 'la-5', metricKey: 'M_PROTEIN', date: '2026-02-18', carePhase: '初诊基线', value: 18.2, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: 'γ 区单克隆峰' },
        { id: 'la-6', metricKey: 'M_PROTEIN', date: '2026-05-20', carePhase: '观察等待期', value: 18.5, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例市血液病中心', reportId: 'R-A2', private: false, note: '较前相仿' },
        { id: 'la-7', metricKey: 'M_PROTEIN', date: '2026-08-20', carePhase: '观察等待期', value: 18.9, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '较前相仿' },
        { id: 'la-8', metricKey: 'M_PROTEIN', date: '2026-11-18', carePhase: '观察等待期', value: 19.4, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '无快速爬升' },

        { id: 'la-9', metricKey: 'HB', date: '2026-02-18', carePhase: '初诊基线', value: 131, unit: 'g/L', refLow: 120, refHigh: 165, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '无贫血' },
        { id: 'la-10', metricKey: 'HB', date: '2026-05-20', carePhase: '观察等待期', value: 130, unit: 'g/L', refLow: 120, refHigh: 165, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A2', private: false, note: '稳定' },
        { id: 'la-11', metricKey: 'HB', date: '2026-08-20', carePhase: '观察等待期', value: 129, unit: 'g/L', refLow: 120, refHigh: 165, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '稳定' },
        { id: 'la-12', metricKey: 'HB', date: '2026-11-18', carePhase: '观察等待期', value: 128, unit: 'g/L', refLow: 120, refHigh: 165, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '高于启治阈值' },

        { id: 'la-13', metricKey: 'PLT', date: '2026-02-18', carePhase: '初诊基线', value: 218, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '正常' },
        { id: 'la-14', metricKey: 'PLT', date: '2026-08-20', carePhase: '观察等待期', value: 212, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '正常' },
        { id: 'la-15', metricKey: 'PLT', date: '2026-11-18', carePhase: '观察等待期', value: 206, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '正常' },

        { id: 'la-16', metricKey: 'BETA2M', date: '2026-02-18', carePhase: '初诊基线', value: 2.15, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '正常高值' },
        { id: 'la-17', metricKey: 'BETA2M', date: '2026-08-20', carePhase: '观察等待期', value: 2.24, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '轻度波动' },
        { id: 'la-18', metricKey: 'BETA2M', date: '2026-11-18', carePhase: '观察等待期', value: 2.28, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '总体平稳' },

        { id: 'la-19', metricKey: 'VISCOSITY', date: '2026-02-18', carePhase: '初诊基线', value: 1.9, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '轻度偏高，无症状' },
        { id: 'la-20', metricKey: 'VISCOSITY', date: '2026-08-20', carePhase: '观察等待期', value: 2.0, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例市血液病中心', reportId: 'R-A3', private: false, note: '远低于 4.0 cP' },
        { id: 'la-21', metricKey: 'VISCOSITY', date: '2026-11-18', carePhase: '观察等待期', value: 2.1, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '无视力及出血不适' },

        { id: 'la-22', metricKey: 'IGM_FLARE_LDH', date: '2026-02-18', carePhase: '初诊基线', value: 168, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例市血液病中心', reportId: 'R-A1', private: false, note: '正常' },
        { id: 'la-23', metricKey: 'IGM_FLARE_LDH', date: '2026-11-18', carePhase: '观察等待期', value: 174, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例市血液病中心', reportId: 'R-A4', private: false, note: '正常' },

        { id: 'la-24', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-02-18', carePhase: '初诊基线', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '无麻木、无视物模糊' },
        { id: 'la-25', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-08-20', carePhase: '观察等待期', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '日常活动正常' },
        { id: 'la-26', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-11-18', carePhase: '观察等待期', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '无不适' }
      ],
      hyperviscosityLogs: [
        { id: 'hv-a1', loggedOn: '2026-02-18', viscosityCp: 1.9, igmGL: 24.8, visionBlurFlag: 0, mucosalBleedFlag: 0, headacheDizzyFlag: 0, fundusExamText: '初诊眼科眼底基线：视盘边界清，视网膜动静脉比例正常，未见出血或渗出。', emergencyFlag: 0, note: '无高黏滞表现', private: false },
        { id: 'hv-a2', loggedOn: '2026-11-18', viscosityCp: 2.1, igmGL: 26.2, visionBlurFlag: 0, mucosalBleedFlag: 0, headacheDizzyFlag: 0, fundusExamText: '复查眼底同前，未见视网膜静脉腊肠样扩张。', emergencyFlag: 0, note: '继续定期随访', private: false }
      ],
      neuropathyCryoLogs: [
        { id: 'nc-a1', loggedOn: '2026-02-18', numbnessSite: '无手足麻木', neuroLevel: 0, antiMagText: '抗-MAG 抗体阴性', raynaudColdFlag: 0, cryoCheckText: '冷球蛋白定性阴性、冷凝集素滴度正常', org: '示例市血液病中心', note: '基线筛查阴性', private: false }
      ],
      btkiSafetyLogs: [
        { id: 'bs-a1', assessedOn: '2026-11-18', btkiDrugText: '未用 BTKi（观察等待期）', afibPalpitation: 0, bpText: '126/78 mmHg', bruisingBleedText: '无皮肤瘀斑或出血', ecgEchoText: '窦性心律，心电图正常', periOpHoldNote: '当前未服抗血小板或 BTKi', org: '示例市血液病中心', note: '基础心电图留档备查', private: false }
      ],
      infectionCytopeniaLogs: [
        { id: 'ic-a1', loggedOn: '2026-11-18', hbVal: 128, pltVal: 206, ancVal: 3.4, iggVal: 9.2, tempMaxC: 36.6, prophylaxisNote: '已完成乙肝五项及年度灭活流感疫苗接种', emergencyFlag: 0, note: '血象与 IgG 正常', private: false }
      ],
      meds: [
        { id: 'med-a1', name: '暂无抗肿瘤用药（观察等待）', schedule: '每 3 个月复查血常规与 IgM/M 蛋白', since: '2026-02-18', note: '按医生原话观察，不自行服用偏方或保健品', private: false }
      ],
      visitPrep: [
        { id: 'vp-a1', itemKind: 'question', content: '最近 9 个月 IgM 从 24.8 缓慢升到 26.2 g/L，这种幅度是否仍在观察等待安全范围内？', sourceRef: 'IGM 时序变动', selectedForExport: true, addedOn: '2026-11-20', answered: false, private: false },
        { id: 'vp-a2', itemKind: 'question', content: '明年是否需要复查眼科眼底或腹部超声？哪些症状出现时要立刻提前挂号？', sourceRef: '高黏滞预警', selectedForExport: true, addedOn: '2026-11-20', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel-a1', kind: 'wait_anxiety', notedOn: '2026-11-19', topic: '观察等待心理调适', body: '私密心事：虽然医生说暂时不用吃药是好事，但每次抽血前一周还是会睡不好，担心 IgM 突然飙升，不想让孩子跟着焦虑。', author: '本人', private: true }
      ],
      reports: [
        { id: 'R-A1', title: '初诊骨髓活检、流式与 MYD88/CXCR4 基因报告', kind: '骨髓与MYD88基因', reportedOn: '2026-02-18', sourceState: '原件已登记', keyFinding: 'LPL/WM 浸润 22%；MYD88 L265P 阳性、CXCR4 野生型；IgM-κ 限制性。', fullText: '【骨髓活检原话】骨髓增生活跃，小淋巴细胞及浆细胞样淋巴细胞浸润约 22%。【分子检测】MYD88 L265P 错义突变阳性；CXCR4 基因 300-352 位点未检出无义/移码突变（野生型）。【临床记录】无症状冒烟型 WM，建议观察等待。', private: false },
        { id: 'R-A4', title: '2026-11 血清 IgM、SPEP 与血浆黏滞度复查单', kind: '免疫固定电泳SPEP', reportedOn: '2026-11-18', sourceState: '原件已登记', keyFinding: 'IgM 26.2 g/L，M 蛋白 19.4 g/L，血浆黏滞度 2.1 cP，Hb 128 g/L。', fullText: '【免疫球蛋白】IgM 26.2 g/L（参考 0.4–2.3），IgG 9.2 g/L，IgA 1.4 g/L。【SPEP】单克隆 M 蛋白 19.4 g/L。【血浆黏滞度】2.1 cP。【血常规】Hb 128 g/L，PLT 206 ×10^9/L。', private: false }
      ],
      docs: [
        { id: 'doc-a1', name: '2026-02-18_骨髓活检与MYD88基因报告.pdf', docType: '基因与病理', docDate: '2026-02-18', state: '已核对', private: false },
        { id: 'doc-a2', name: '2026-11-18_IgM与血浆黏滞度复查单.pdf', docType: '化验报告', docDate: '2026-11-18', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h-a1', name: '示例市血液病中心', dept: '淋巴瘤与骨髓瘤专病门诊', contact: '复诊预约平台 / 门诊楼 4 层', ver: 1 }
      ],
      savedTrials: ['NCT00923507', 'NCT04840602']
    },
    {
      id: 'B',
      name: '顾明远（示例 B · 血浆置换 + 泽布替尼 BTKi）',
      ageYears: 68,
      tag: '有症状 WM/LPL · MYD88+ / CXCR4 WHIM+ · 泽布替尼维持第 9 个月',
      headline: '初诊因 IgM 62.5 g/L 伴高黏滞（4.6 cP、视物模糊与鼻衄）先予 2 次血浆置换急降，随后启泽布替尼 160 mg bid 长期维持，目前 IgM 降至 14.2 g/L、Hb 回升至 124 g/L。',
      anchorDate: '2026-02-25',
      anchorLabel: '泽布替尼（BTKi）启治日',
      actionPlan: '【医生原话照录】血浆置换后已顺利过渡至泽布替尼 160 mg 每日两次口服维持；目前 IgM 持续下降至 14.2 g/L、血浆黏滞度恢复至 1.8 cP、血红蛋白升至 124 g/L。请继续规律服药，每周监测静息血压与心率，注意观察皮肤瘀斑及足底麻木变化；如需拔牙或胃肠镜活检，务必提前 3–7 天联系血液科评估停药窗口。',
      isDemo: true,
      pathology: {
        specimenDate: '2026-02-12',
        biopsySite: '左髂后上棘骨髓活检 + 外周血分子检测',
        histologyText: '骨髓增生明显活跃，淋巴浆细胞弥漫浸润占 58%，伴肥大细胞增多；免疫组化 CD20+、CD138 部分浆细胞+、IgM+，符合华氏巨球蛋白血症（WM/LPL）。',
        bmInfiltrationPct: 58,
        myd88Status: 'mutated',
        cxcr4Status: 'nonsense',
        genotypeLabel: 'MYD88 L265P 阳性 / CXCR4 无义突变（S338X）',
        flowImmunophenotypeText: 'CD19+、CD20+、CD79a+、sIgM 强阳性、κ 轻链限制性；CD5-、CD10-、CD23-。',
        kappaLambdaChain: 'IgM-κ（Kappa 轻链限制性）',
        ipsswmDocumentedText: '病历原话：初诊 IPSSWM 记为高危组（年龄 >65 岁、Hb 88 g/L、β2-MG 4.1 mg/L、IgM 62.5 g/L）',
        cryoglobulinStatus: 'negative',
        coldAgglutininStatus: 'negative',
        pathologyOrg: '示例省人民医院血液科分子诊断中心',
        reportRef: 'BM-2026-0212-WM'
      },
      igmAssessments: [
        {
          id: 'igm-b1', assessedOn: '2026-02-12', timepointLabel: '启治前基线（高黏滞期）',
          igmGL: 62.5, mProteinGL: 46.8, ifeTypeText: 'IgM-κ 型高幅单克隆条带',
          bmLplPct: 58, spleenNodeText: '增强 CT：脾脏轻度增大（肋下 2.5 cm），腹膜后多发小淋巴结',
          doctorNoteVerbatim: '伴视物模糊、反复鼻衄及血浆黏滞度 4.6 cP，立即安排 2 次血浆置换降黏滞，后启泽布替尼治疗。',
          scanOrg: '示例省人民医院', note: '急诊高黏滞处理起点'
        },
        {
          id: 'igm-b2', assessedOn: '2026-02-22', timepointLabel: '2 次血浆置换后',
          igmGL: 31.4, mProteinGL: 24.0, ifeTypeText: 'IgM-κ 条带幅度明显减低',
          bmLplPct: null, spleenNodeText: '眼底复查：视网膜静脉迂曲明显减轻，视物模糊消退',
          doctorNoteVerbatim: '高黏滞症状缓解，黏滞度降至 2.4 cP，按计划启动泽布替尼 160 mg bid。',
          scanOrg: '示例省人民医院', note: '顺利过渡至口服 BTKi'
        },
        {
          id: 'igm-b3', assessedOn: '2026-08-26', timepointLabel: '泽布替尼第 6 个月',
          igmGL: 19.6, mProteinGL: 14.5, ifeTypeText: 'IgM-κ 条带较基线持续变浅',
          bmLplPct: null, spleenNodeText: '腹部超声：脾脏回缩至肋下未及',
          doctorNoteVerbatim: '伴 CXCR4 突变起效稳步推进，Hb 升至 118 g/L，耐受良好。',
          scanOrg: '示例省人民医院', note: '半年里程碑复查'
        },
        {
          id: 'igm-b4', assessedOn: '2026-11-20', timepointLabel: '泽布替尼第 9 个月',
          igmGL: 14.2, mProteinGL: 10.1, ifeTypeText: 'IgM-κ 单克隆条带进一步减低',
          bmLplPct: null, spleenNodeText: '浅表淋巴结及脾脏均未见肿大',
          doctorNoteVerbatim: '血清 IgM 与 M 蛋白持续下行，血象恢复满意，继续原剂量维持并每 3 个月复查。',
          scanOrg: '示例省人民医院', note: '最新一次随访'
        }
      ],
      treatments: [
        {
          id: 'tr-b1', courseKind: 'tpe', title: '血浆置换（TPE ×2）',
          regimenText: '单采血浆置换 2 次（隔日 1 次，每次置换约 1.2 倍血浆容量）急降五聚体 IgM',
          startDate: '2026-02-15', endDate: '2026-02-21', tpeSessions: 2, cycleCount: null,
          igmFlareNote: '血浆置换快速降黏滞，未联用利妥昔单抗，避免 IgM Flare',
          statusText: '已完成', org: '示例省人民医院血液净化室', note: '黏滞度由 4.6 降至 2.4 cP'
        },
        {
          id: 'tr-b2', courseKind: 'btki', title: '泽布替尼（BTKi 维持）',
          regimenText: '泽布替尼（Zanubrutinib）160 mg bid 口服持续维持治疗',
          startDate: '2026-02-25', endDate: null, tpeSessions: null, cycleCount: 9,
          igmFlareNote: '单药 BTKi 方案，无利妥昔单抗相关 IgM 骤升；持续监测房颤与瘀斑',
          statusText: '进行中', org: '示例省人民医院血液科', note: 'CXCR4 突变仍获稳步 IgM 下降'
        }
      ],
      labs: [
        { id: 'lb-1', metricKey: 'IGM', date: '2026-02-12', carePhase: '初诊基线', value: 62.5, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '高黏滞基线' },
        { id: 'lb-2', metricKey: 'IGM', date: '2026-02-22', carePhase: '血浆置换急降期', value: 31.4, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B2', private: false, note: 'TPE 后减半' },
        { id: 'lb-3', metricKey: 'IGM', date: '2026-05-24', carePhase: 'BTKi维持期', value: 25.8, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '泽布替尼 3 月' },
        { id: 'lb-4', metricKey: 'IGM', date: '2026-08-26', carePhase: 'BTKi维持期', value: 19.6, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '泽布替尼 6 月' },
        { id: 'lb-5', metricKey: 'IGM', date: '2026-11-20', carePhase: 'BTKi维持期', value: 14.2, unit: 'g/L', refLow: 0.4, refHigh: 2.3, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '泽布替尼 9 月持续下降' },

        { id: 'lb-6', metricKey: 'M_PROTEIN', date: '2026-02-12', carePhase: '初诊基线', value: 46.8, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '基线高 M 峰' },
        { id: 'lb-7', metricKey: 'M_PROTEIN', date: '2026-02-22', carePhase: '血浆置换急降期', value: 24.0, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例省人民医院', reportId: 'R-B2', private: false, note: 'TPE 后明显回落' },
        { id: 'lb-8', metricKey: 'M_PROTEIN', date: '2026-05-24', carePhase: 'BTKi维持期', value: 19.2, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '稳步下行' },
        { id: 'lb-9', metricKey: 'M_PROTEIN', date: '2026-08-26', carePhase: 'BTKi维持期', value: 14.5, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '持续下行' },
        { id: 'lb-10', metricKey: 'M_PROTEIN', date: '2026-11-20', carePhase: 'BTKi维持期', value: 10.1, unit: 'g/L', refLow: 0, refHigh: 0, method: '血清蛋白电泳SPEP', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '较基线下降明显' },

        { id: 'lb-11', metricKey: 'HB', date: '2026-02-12', carePhase: '初诊基线', value: 88, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '中度贫血' },
        { id: 'lb-12', metricKey: 'HB', date: '2026-05-24', carePhase: 'BTKi维持期', value: 109, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '显著回升' },
        { id: 'lb-13', metricKey: 'HB', date: '2026-08-26', carePhase: 'BTKi维持期', value: 118, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '接近正常' },
        { id: 'lb-14', metricKey: 'HB', date: '2026-11-20', carePhase: 'BTKi维持期', value: 124, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '乏力明显改善' },

        { id: 'lb-15', metricKey: 'PLT', date: '2026-02-12', carePhase: '初诊基线', value: 96, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '轻度减低' },
        { id: 'lb-16', metricKey: 'PLT', date: '2026-05-24', carePhase: 'BTKi维持期', value: 138, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '恢复正常' },
        { id: 'lb-17', metricKey: 'PLT', date: '2026-08-26', carePhase: 'BTKi维持期', value: 152, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '稳定正常' },
        { id: 'lb-18', metricKey: 'PLT', date: '2026-11-20', carePhase: 'BTKi维持期', value: 158, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血常规五分类', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '稳定正常' },

        { id: 'lb-19', metricKey: 'BETA2M', date: '2026-02-12', carePhase: '初诊基线', value: 4.10, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '基线升高' },
        { id: 'lb-20', metricKey: 'BETA2M', date: '2026-05-24', carePhase: 'BTKi维持期', value: 3.05, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '回落' },
        { id: 'lb-21', metricKey: 'BETA2M', date: '2026-08-26', carePhase: 'BTKi维持期', value: 2.48, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '继续下降' },
        { id: 'lb-22', metricKey: 'BETA2M', date: '2026-11-20', carePhase: 'BTKi维持期', value: 2.18, unit: 'mg/L', refLow: 0.8, refHigh: 2.2, method: '免疫比浊法', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '已入参考区间' },

        { id: 'lb-23', metricKey: 'VISCOSITY', date: '2026-02-12', carePhase: '初诊基线', value: 4.6, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '高黏滞急症预警' },
        { id: 'lb-24', metricKey: 'VISCOSITY', date: '2026-02-22', carePhase: '血浆置换急降期', value: 2.4, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例省人民医院', reportId: 'R-B2', private: false, note: '血浆置换后急降' },
        { id: 'lb-25', metricKey: 'VISCOSITY', date: '2026-05-24', carePhase: 'BTKi维持期', value: 2.1, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '平稳回落' },
        { id: 'lb-26', metricKey: 'VISCOSITY', date: '2026-08-26', carePhase: 'BTKi维持期', value: 1.9, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '接近正常' },
        { id: 'lb-27', metricKey: 'VISCOSITY', date: '2026-11-20', carePhase: 'BTKi维持期', value: 1.8, unit: 'cP', refLow: 1.4, refHigh: 1.8, method: '毛细管黏滞度法', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '恢复正常上限' },

        { id: 'lb-28', metricKey: 'IGM_FLARE_LDH', date: '2026-02-12', carePhase: '初诊基线', value: 242, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例省人民医院', reportId: 'R-B1', private: false, note: '基线高值' },
        { id: 'lb-29', metricKey: 'IGM_FLARE_LDH', date: '2026-05-24', carePhase: 'BTKi维持期', value: 196, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例省人民医院', reportId: 'R-B3', private: false, note: '无骤升' },
        { id: 'lb-30', metricKey: 'IGM_FLARE_LDH', date: '2026-08-26', carePhase: 'BTKi维持期', value: 184, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例省人民医院', reportId: 'R-B4', private: false, note: '正常' },
        { id: 'lb-31', metricKey: 'IGM_FLARE_LDH', date: '2026-11-20', carePhase: 'BTKi维持期', value: 178, unit: 'U/L', refLow: 120, refHigh: 250, method: '生化速率法', org: '示例省人民医院', reportId: 'R-B5', private: false, note: '稳定正常' },

        { id: 'lb-32', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-02-12', carePhase: '初诊基线', value: 3, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '视物模糊+鼻衄+双足麻木' },
        { id: 'lb-33', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-02-22', carePhase: '血浆置换急降期', value: 2, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '视力清晰，仍偶发足底麻木' },
        { id: 'lb-34', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-05-24', carePhase: 'BTKi维持期', value: 1, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '仅轻度足底袜套感麻木' },
        { id: 'lb-35', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-08-26', carePhase: 'BTKi维持期', value: 1, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '夜间麻木减轻' },
        { id: 'lb-36', metricKey: 'WM_NEURO_VISCOSITY', date: '2026-11-20', carePhase: 'BTKi维持期', value: 1, unit: '级', refLow: 0, refHigh: 0, method: '自评记录', org: '本人自录', reportId: '', private: false, note: '轻度麻木不影响步行' }
      ],
      hyperviscosityLogs: [
        { id: 'hv-b1', loggedOn: '2026-02-12', viscosityCp: 4.6, igmGL: 62.5, visionBlurFlag: 1, mucosalBleedFlag: 1, headacheDizzyFlag: 1, fundusExamText: '眼科急会诊原话：双眼视网膜静脉明显迂曲扩张呈腊肠样，周边见少许火焰状出血。', emergencyFlag: 1, note: '当即收住院行血浆置换', private: false },
        { id: 'hv-b2', loggedOn: '2026-02-22', viscosityCp: 2.4, igmGL: 31.4, visionBlurFlag: 0, mucosalBleedFlag: 0, headacheDizzyFlag: 0, fundusExamText: '2 次血浆置换后复查眼底：视网膜静脉迂曲显著缓解，无新发出血。', emergencyFlag: 0, note: '高黏滞急症解除', private: false },
        { id: 'hv-b3', loggedOn: '2026-11-20', viscosityCp: 1.8, igmGL: 14.2, visionBlurFlag: 0, mucosalBleedFlag: 0, headacheDizzyFlag: 0, fundusExamText: '眼科随访：眼底出血完全吸收，视力平稳。', emergencyFlag: 0, note: '黏滞度恢复正常', private: false }
      ],
      neuropathyCryoLogs: [
        { id: 'nc-b1', loggedOn: '2026-02-18', numbnessSite: '双足底及脚趾对称性针刺样麻木', neuroLevel: 2, antiMagText: '抗-MAG 抗体弱阳性（1:1600）', raynaudColdFlag: 0, cryoCheckText: '冷球蛋白阴性，无遇冷指端发白发紫', org: '示例省人民医院神经内科会诊', note: '考虑 IgM 相关轻中度感觉神经病变', private: false },
        { id: 'nc-b2', loggedOn: '2026-11-20', numbnessSite: '双足趾轻度麻木，步行稳', neuroLevel: 1, antiMagText: '复诊拟评估是否复测滴度', raynaudColdFlag: 0, cryoCheckText: '冬季注意保暖，无雷诺现象', org: '本人自录', note: '随 IgM 下降症状趋稳', private: false }
      ],
      btkiSafetyLogs: [
        { id: 'bs-b1', assessedOn: '2026-05-24', btkiDrugText: '泽布替尼 160 mg bid', afibPalpitation: 0, bpText: '134/82 mmHg', bruisingBleedText: '前臂偶见 1–2 cm 皮肤瘀斑，无牙龈或消化道出血', ecgEchoText: '心电图：窦性心律 72 次/分，未见房颤', periOpHoldNote: '已记住拔牙/有创操作前需提前 3–7 天请血液科评估停药', org: '示例省人民医院', note: '总体耐受良好', private: false },
        { id: 'bs-b2', assessedOn: '2026-11-20', btkiDrugText: '泽布替尼 160 mg bid', afibPalpitation: 0, bpText: '130/78 mmHg', bruisingBleedText: '近 1 个月偶发轻度瘀斑，无鼻衄', ecgEchoText: '心电图：窦性心律 68 次/分，QTc 正常；超声心动图 LVEF 64%', periOpHoldNote: '近期计划洗牙，复诊时向医生确认是否需暂停泽布替尼', org: '示例省人民医院', note: '心律与血压平稳', private: false }
      ],
      infectionCytopeniaLogs: [
        { id: 'ic-b1', loggedOn: '2026-11-20', hbVal: 124, pltVal: 158, ancVal: 2.8, iggVal: 6.8, tempMaxC: 36.5, prophylaxisNote: '乙肝核心抗体阴性；日常注意口腔卫生与季节性灭活流感疫苗', emergencyFlag: 0, note: '近半年无发热感染住院', private: false }
      ],
      meds: [
        { id: 'med-b1', name: '泽布替尼胶囊（Zanubrutinib）', schedule: '160 mg 口服 每日 2 次（早晚固定时间）', since: '2026-02-25', note: '避免与强效 CYP3A 抑制剂或西柚同服；有创操作前联系医生', private: false },
        { id: 'med-b2', name: '甲钴胺片', schedule: '0.5 mg 口服 每日 3 次', since: '2026-03-05', note: '辅助缓解双足末梢麻木', private: false }
      ],
      visitPrep: [
        { id: 'vp-b1', itemKind: 'question', content: '下个月打算去口腔科洗牙和补牙，泽布替尼是否需要提前停药几天？停药后几天恢复？', sourceRef: 'BTKi 围术期安全', selectedForExport: true, addedOn: '2026-11-21', answered: false, private: false },
        { id: 'vp-b2', itemKind: 'question', content: '目前 IgM 已从 62.5 降至 14.2 g/L，CXCR4 突变情况下一般多久会进入平台期？是否需要复查骨穿？', sourceRef: 'IgM/M蛋白评估', selectedForExport: true, addedOn: '2026-11-21', answered: false, private: false },
        { id: 'vp-b3', itemKind: 'question', content: '前臂偶尔出现硬币大小瘀斑，血小板 158 正常，这属于泽布替尼常见现象还是需要调剂量？', sourceRef: 'BTKi 安全随访', selectedForExport: true, addedOn: '2026-11-22', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel-b1', kind: 'btki_burden', notedOn: '2026-11-21', topic: '长期口服靶向药心理负担', body: '私密心事：虽然血红蛋白涨上来了，但想到要一直吃泽布替尼、还要担心以后耐药或房颤，夜里偶尔会胸闷失眠，暂时不想让退休前的老同事知道我的诊断。', author: '本人', private: true }
      ],
      reports: [
        { id: 'R-B1', title: '2026-02 骨髓活检、MYD88/CXCR4 基因及高黏滞急诊小结', kind: '骨髓与MYD88基因', reportedOn: '2026-02-12', sourceState: '原件已登记', keyFinding: '骨髓 LPL 58%；MYD88 L265P+ / CXCR4 S338X+；IgM 62.5 g/L，黏滞度 4.6 cP。', fullText: '【出院小结原话】主因视物模糊、反复鼻衄就诊，查 IgM 62.5 g/L、血浆黏滞度 4.6 cP、Hb 88 g/L，骨髓活检证实 WM/LPL（58%），MYD88 L265P 阳性、CXCR4 无义突变阳性。行 2 次血浆置换后黏滞度降至 2.4 cP，症状缓解，出院予泽布替尼 160 mg bid 长期维持。', private: false },
        { id: 'R-B5', title: '2026-11 泽布替尼维持第 9 个月综合复查报告', kind: '治疗随访小结', reportedOn: '2026-11-20', sourceState: '原件已登记', keyFinding: 'IgM 14.2 g/L，M 蛋白 10.1 g/L，Hb 124 g/L，黏滞度 1.8 cP，心电图窦律。', fullText: '【血液科复查】IgM 14.2 g/L，SPEP M 蛋白 10.1 g/L，β2-MG 2.18 mg/L，血浆黏滞度 1.8 cP，Hb 124 g/L，PLT 158 ×10^9/L，心电图窦性心律，LVEF 64%。继续泽布替尼原剂量维持。', private: false }
      ],
      docs: [
        { id: 'doc-b1', name: '2026-02-12_骨髓活检与MYD88_CXCR4基因报告.pdf', docType: '基因与病理', docDate: '2026-02-12', state: '已核对', private: false },
        { id: 'doc-b2', name: '2026-02-22_血浆置换出院小结与眼底复查.pdf', docType: '住院小结', docDate: '2026-02-22', state: '已核对', private: false },
        { id: 'doc-b3', name: '2026-11-20_泽布替尼9月随访化验与心电图.pdf', docType: '随访报告', docDate: '2026-11-20', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h-b1', name: '示例省人民医院', dept: '血液内科（淋巴瘤亚专科）', contact: '血液科门诊 3 楼 / 急诊绿色通道', ver: 1 },
        { id: 'h-b2', name: '示例省人民医院', dept: '眼科（眼底病门诊）', contact: '眼底照相随访预约', ver: 1 }
      ],
      savedTrials: ['NCT05294731', 'NCT07609862', 'NCT04728893']
    }
  ]

  global.DEMO_DATA = {
    TODAY: '2026-11-24',
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SNAPSHOT_META: TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
