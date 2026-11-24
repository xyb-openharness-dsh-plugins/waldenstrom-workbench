/* 36 号 · 疾病概要（华氏巨球蛋白血症 Waldenström Macroglobulinemia / LPL · 小华宝 WaldPal · NCCN #31 / 罕见病 #85）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · ICD-10: C88.0）',
  brand: '小华宝 WaldPal',
  updated: '2026-11-24',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: '华氏巨球蛋白血症（WM）是一种罕见的惰性成熟 B 细胞淋巴瘤，属于淋巴浆细胞淋巴瘤（LPL）的亚型，核心特征为骨髓淋巴浆细胞浸润并伴血清单克隆 IgM（M 蛋白）升高，已被纳入我国《第二批罕见病目录》（第 85 号）。',
      points: [
        '基因分型特征：超过 90% 的 WM 患者存在 MYD88 L265P 突变，约 30%–40% 伴发 CXCR4（WHIM 样无义或移码）突变；MYD88/CXCR4 基因状态是主诊医生评估起效速度与 BTK 抑制剂选择的重要参考。',
        '高黏滞与 IgM 相关表现：五聚体 IgM 分子量巨大，显著升高时可引发血浆黏滞度增高（高黏滞综合征：视物模糊、眼底静脉迂曲、鼻衄/牙龈出血、头晕头痛），也可引起抗-MAG 周围神经病变、冷球蛋白血症或冷凝集素溶血。',
        'IPSSWM 与观察等待口径：无症状患者（冒烟型 WM）通常采用观察等待（Watch & Wait）；本工作台仅原话照录医生病历中的分型与 IPSSWM 记录，绝不系统推算。'
      ],
      sources: [
        {
          org: 'NCCN Clinical Practice Guidelines in Oncology',
          doc: 'Waldenström Macroglobulinemia / Lymphoplasmacytic Lymphoma (NCCN #31)',
          version: '公开指南条目',
          original: false,
          secondaryUrl: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1475',
          note: '官方入口（需注册访问原件）'
        },
        {
          org: 'IWWM (International Workshop on Waldenström Macroglobulinemia)',
          doc: 'IWWM Consensus Guidelines for Diagnosis and Treatment of WM',
          version: 'IWWM-11 / IWWM-12',
          original: false,
          secondaryUrl: 'https://iwmf.com/diagnosis-and-treatment/',
          note: '国际华氏巨球蛋白血症共识与患者教育入口'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南整理客观字段结构，明确标注来源与原件取得状态，所有数值解读与治疗决策均归主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['NCCN', 'Waldenström Macroglobulinemia / LPL Guidelines (#31)', '公开条目', { url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1475', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 临床版需在官网注册登录后阅读，本台未随包分发原件' }, '对齐 MYD88/CXCR4 基因分型、观察等待、BTKi/BR/血浆置换路径与随访重点'],
          ['IWWM / CSCO', 'IWWM 共识与中国 WM/LPL 诊疗指南', '国际/国内共识', { nolink: true, text: '公开文献口径已核', note: '对齐血清 IgM、M 蛋白、血浆黏滞度与 IgM Flare 监测口径' }, '明确高黏滞预警、周围神经与冷球蛋白专护记录字段，仅照录医生原话'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '贫血（Hb）、血小板减少（PLT）、周围感觉神经病变与出血不良反应对照'],
          ['ClinicalTrials.gov', 'API v2 离线快照（569 条）', '2026-11-24', { url: 'https://clinicaltrials.gov/search?cond=Waldenstrom%20Macroglobulinemia', kind: 'hub', text: '官方检索入口 ↗', note: '官方检索入口，本台仅保存离线快照供粗筛对账' }, '展示研究三要素与粗筛符合度（登记状态未核实）']
        ]
      },
      sources: [
        {
          org: 'NCCN',
          doc: 'Waldenström Macroglobulinemia / LPL Guidelines (#31)',
          version: '官方入口',
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1475',
          note: 'NCCN 官网目录入口（需注册）'
        },
        {
          org: 'NCI CTCAE',
          doc: 'CTCAE v5.0 Quick Reference',
          version: 'v5.0',
          original: true,
          kind: 'pdf',
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          note: '公开 PDF 原件'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 治疗版图与核心监测维度',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://iwmf.com/diagnosis-and-treatment/',
        rationale: '严格按照 IWMF/IWWM 与 NCCN #31 共识的观察等待、紧急降黏滞（血浆置换）、一线 BTKi / 免疫化疗与长期维持顺序呈现，不作个体排序推荐。'
      },
      intro: '华氏巨球蛋白血症属于慢性惰性病程，治疗强调“有指征才启动”、高黏滞先血浆置换急降、长期口服 BTKi 关注心律/出血安全，以及使用利妥昔单抗时防范 IgM 骤升（IgM Flare）。',
      points: [
        '无症状观察等待（Watch & Wait）：无贫血（Hb 稳定）、无高黏滞症状、无显著淋巴结/脾肿大或症状性神经病变时，指南常建议定期监测 IgM、血常规与黏滞度，避免过早干预。',
        '急症降黏滞与系统治疗：出现高黏滞综合征时可先予血浆置换（TPE）快速清除五聚体 IgM；系统治疗常见共价 BTK 抑制剂（泽布替尼、伊布替尼、奥布替尼等）长期口服，或固定疗程免疫化疗（BR 苯达莫司汀+利妥昔单抗、DRC 等）。',
        '4 组 8 项核心监测：IgM 与 M 蛋白负荷（IGM、M_PROTEIN）、血象（HB、PLT）、黏滞度与负荷标志（BETA2M、VISCOSITY）及 IgM 骤升/神经视力困扰（IGM_FLARE_LDH、WM_NEURO_VISCOSITY 离散节点）。',
        '以上仅为公开指南中的常见治疗路径与监测框架，不代表任何一项适合你；具体治疗方案与用药调整需要问你的医生。'
      ],
      sources: [
        {
          org: 'IWMF / IWWM',
          doc: 'Treatment Options for Waldenström Macroglobulinemia',
          version: '2025–2026',
          original: false,
          url: 'https://iwmf.com/diagnosis-and-treatment/',
          secondaryUrl: 'https://iwmf.com/diagnosis-and-treatment/',
          note: '观察等待、血浆置换、BTKi 与固定疗程免疫化疗循证摘要'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 临床研究趋势与长期随访照护',
      intro: '近年 WM/LPL 临床研究重点聚焦非共价 BTK 抑制剂（如匹妥布替尼/Nemtabrutinib）、BTK 蛋白降解剂（如 BGB-16673）、BCL-2 抑制剂（维奈克拉/Lacutoclax）固定疗程联合方案，以期克服耐药并减少长期服药负担。',
      points: [
        '固定疗程与无化疗联合：BTKi 联合 BCL-2 抑制剂（如泽布替尼/伊布替尼/Rocbrutinib 联合 BCL-2i）或 CD20 单抗的有限疗程探索，正成为初治与复发难治 WM 的重要临床试验方向。',
        '长期服药安全与围术期提醒：口服 BTKi 期间需规律关注静息血压、心悸/房颤心电图、皮肤瘀斑出血，拔牙或有创操作前务必提前与血液科医生确认是否需短期停药。',
        '本台临床试验检索采用「研究目的 / 给药方式 / 用药方案与关键入排」三要素展示，并严格执行健康人群/预防性疫苗红线排除（直接判定「硬性条件不满足」pct: 0）。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'Waldenström Macroglobulinemia / LPL Studies Snapshot (569 Studies)',
          version: 'API v2',
          entry: true,
          url: 'https://clinicaltrials.gov/search?cond=Waldenstrom%20Macroglobulinemia',
          note: '公开试验检索入口，具体入组资格以研究中心现场核实为准'
        }
      ]
    }
  ]
};
