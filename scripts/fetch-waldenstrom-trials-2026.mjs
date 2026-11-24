#!/usr/bin/env node
/**
 * fetch-waldenstrom-trials-2026.mjs
 *
 * 从 ClinicalTrials.gov API v2 拉取华氏巨球蛋白血症（Waldenström Macroglobulinemia /
 * Lymphoplasmacytic Lymphoma）真实临床试验快照，去重并排除健康人群/预防性疫苗试验，
 * 生成：
 *   - research/waldenstrom/trials.jsonl
 *   - research/waldenstrom/trials.sqlite
 *   - research/waldenstrom/SUMMARY.md
 *   - research/waldenstrom/manifest.json
 *   - research/trials-snapshot.json
 *
 * 校验：node scripts/check-trial-snapshot.mjs .
 */
import { createHash } from 'node:crypto'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const OUT_DIR = join(ROOT, 'research', 'waldenstrom')
const SNAPSHOT_JSON_PATH = join(ROOT, 'research', 'trials-snapshot.json')

const SNAPSHOT_DATE = '2026-11-24'
const API_BASE = 'https://clinicaltrials.gov/api/v2/studies'
const QUERIES = [
  { query: 'Waldenstrom Macroglobulinemia', sourceId: 'ctgov-wm' },
  { query: 'Lymphoplasmacytic Lymphoma', sourceId: 'ctgov-lpl' },
]

const STATUS_ZH = {
  RECRUITING: '招募中',
  NOT_YET_RECRUITING: '尚未招募',
  ACTIVE_NOT_RECRUITING: '进行中（停止招募）',
  ENROLLING_BY_INVITATION: '定向邀请招募',
  COMPLETED: '已完成',
  TERMINATED: '已终止',
  WITHDRAWN: '已撤回',
  SUSPENDED: '已暂停',
  UNKNOWN: '状态未知',
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')

async function fetchQuery(query) {
  const studies = []
  let nextPageToken = null
  let totalCount = 0
  let pages = 0

  while (true) {
    const url = new URL(API_BASE)
    url.searchParams.set('query.cond', query)
    url.searchParams.set('pageSize', '200')
    url.searchParams.set('countTotal', 'true')
    if (nextPageToken) url.searchParams.set('pageToken', nextPageToken)

    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'waldenstrom-workbench/0.1 (WaldPal)' },
    })
    if (!res.ok) {
      throw new Error(`ClinicalTrials.gov API HTTP ${res.status} for "${query}"`)
    }
    const data = await res.json()
    if (pages === 0 && typeof data.totalCount === 'number') totalCount = data.totalCount
    if (Array.isArray(data.studies)) studies.push(...data.studies)
    pages += 1
    nextPageToken = data.nextPageToken || null
    if (!nextPageToken || pages >= 20) break
  }

  return { studies, totalCount, pages }
}

function isExcludedHealthyOrVaccine(study) {
  const p = study.protocolSection || {}
  const id = p.identificationModule || {}
  const design = p.designModule || {}
  const elig = p.eligibilityModule || {}
  const arms = p.armsInterventionsModule || {}

  const title = `${id.briefTitle || ''} ${id.officialTitle || ''}`.toLowerCase()
  const purpose = String(design.designInfo?.primaryPurpose || '').toUpperCase()
  const healthy = elig.healthyVolunteers === true
  const interventions = (arms.interventions || []).map((i) => `${i.type || ''} ${i.name || ''}`).join(' ').toLowerCase()

  const mentionsVaccine = /\b(vaccine|vaccination|covid-19|sars-cov-2|influenza|herpes zoster|shingrix|pneumococcal|prophylactic)\b/i.test(
    `${title} ${interventions}`,
  )
  const mentionsHealthyOnly = /\bhealthy (volunteers|subjects|adults|participants)\b/i.test(title)

  if (mentionsHealthyOnly) return { excluded: true, reason: 'healthy_volunteers_title' }
  if (purpose === 'PREVENTION' && mentionsVaccine) return { excluded: true, reason: 'prophylactic_vaccine' }
  if (healthy && purpose === 'PREVENTION') return { excluded: true, reason: 'healthy_prevention' }
  return { excluded: false, reason: null }
}

function detectMarkers(text) {
  const markers = []
  if (/MYD88|L265P/i.test(text)) markers.push('MYD88')
  if (/CXCR4|WHIM/i.test(text)) markers.push('CXCR4')
  if (/zanubrutinib|ibrutinib|acalabrutinib|pirtobrutinib|orelabrutinib|tirabrutinib|nemtabrutinib|\bBTK\b/i.test(text)) markers.push('BTKi')
  if (/venetoclax|sonrotoclax|lisaftoclax|\bBCL-?2\b/i.test(text)) markers.push('BCL2i')
  if (/rituximab|obinutuzumab|ofatumumab|\bCD20\b/i.test(text)) markers.push('CD20')
  if (/bendamustine|bortezomib|carfilzomib|ixazomib|cyclophosphamide/i.test(text)) markers.push('免疫化疗/蛋白酶体抑制剂')
  if (/CAR-?T|chimeric antigen receptor|bispecific|epcoritamab|glofitamab|mosunetuzumab|odronextamab|loncastuximab/i.test(text)) {
    markers.push('双抗/CAR-T/ADC')
  }
  return markers
}

function detectLine(text) {
  const hasUntreated = /previously untreated|treatment[- ]na[iï]ve|first[- ]line|frontline|newly diagnosed/i.test(text)
  const hasRR = /relapsed|refractory|previously treated|prior therapy|prior lines/i.test(text)
  if (hasUntreated && !hasRR) return '初治'
  if (hasRR && !hasUntreated) return '复发/难治'
  return '初治或复发/难治'
}

function normalizeStudy(study, mergedSources, retrievedAt) {
  const p = study.protocolSection || {}
  const id = p.identificationModule || {}
  const statusMod = p.statusModule || {}
  const design = p.designModule || {}
  const sponsorMod = p.sponsorCollaboratorsModule || {}
  const condMod = p.conditionsModule || {}
  const armsMod = p.armsInterventionsModule || {}
  const locMod = p.contactsLocationsModule || {}
  const eligMod = p.eligibilityModule || {}
  const descMod = p.descriptionModule || {}

  const nctId = id.nctId
  const title = id.officialTitle || id.briefTitle || nctId
  const briefTitle = id.briefTitle || title
  const overallStatus = statusMod.overallStatus || 'UNKNOWN'
  const studyType = design.studyType || 'UNKNOWN'
  const phases = Array.isArray(design.phases) && design.phases.length ? design.phases : ['NA']

  const leadSponsor = sponsorMod.leadSponsor?.name || 'Unknown'
  const collaborators = (sponsorMod.collaborators || []).map((c) => c.name).filter(Boolean)
  const sponsor = [leadSponsor, ...collaborators]

  const secondaryIds = (id.secondaryIdInfos || []).map((s) => s.id).filter(Boolean)
  const registryNumbers = {
    nctId,
    orgStudyId: id.orgStudyIdInfo?.id || null,
    secondaryIds,
  }

  const dates = {
    startDate: statusMod.startDateStruct?.date || null,
    primaryCompletionDate: statusMod.primaryCompletionDateStruct?.date || null,
    completionDate: statusMod.completionDateStruct?.date || null,
    firstPostedDate: statusMod.studyFirstPostDateStruct?.date || null,
    lastUpdatePostedDate: statusMod.lastUpdatePostDateStruct?.date || null,
  }

  const conditions = condMod.conditions || []
  const interventions = (armsMod.interventions || []).map((i) => ({
    type: i.type || 'OTHER',
    name: i.name || '',
  }))
  const locations = locMod.locations || []
  const countries = [...new Set(locations.map((l) => l.country).filter(Boolean))].sort()
  const chinaCities = [
    ...new Set(
      locations
        .filter((l) => /china|hong kong|taiwan|macau/i.test(String(l.country || '')))
        .map((l) => l.city)
        .filter(Boolean),
    ),
  ].sort()
  const hasChinaSite = countries.some((c) => /china|hong kong|taiwan|macau/i.test(c))

  const combinedText = [
    briefTitle,
    title,
    conditions.join(' '),
    interventions.map((i) => i.name).join(' '),
    descMod.briefSummary || '',
    eligMod.eligibilityCriteria || '',
  ].join('\n')

  const statusNote = `${overallStatus} (${STATUS_ZH[overallStatus] || overallStatus}) · 未核实（以 ClinicalTrials.gov 官方登记页为准）`

  return {
    recordId: `CTGOV:${nctId}`,
    mergedSources: [...new Set(mergedSources)].sort(),
    sourceId: mergedSources[0] || 'ctgov-wm',
    title,
    briefTitle,
    studyType,
    sponsor,
    registryNumbers,
    dates,
    sourceUrl: `https://clinicaltrials.gov/study/${nctId}`,
    retrievedAt,
    statusNote,
    snapshotDate: SNAPSHOT_DATE,
    // 扩展结构化字段（用于本地检索与 35 号三态匹配）
    nctId,
    status: overallStatus,
    statusLabel: STATUS_ZH[overallStatus] || overallStatus,
    phases,
    phase: phases.join(' / '),
    conditions,
    interventions: interventions.map((i) => i.name).filter(Boolean),
    interventionTypes: [...new Set(interventions.map((i) => i.type).filter(Boolean))],
    countries,
    chinaCities,
    hasChinaSite,
    enrollment: design.enrollmentInfo?.count ?? null,
    sex: eligMod.sex || 'ALL',
    minAge: eligMod.minimumAge || null,
    maxAge: eligMod.maximumAge || null,
    healthyVolunteers: Boolean(eligMod.healthyVolunteers),
    briefSummary: (descMod.briefSummary || '').slice(0, 800),
    eligibilityCriteria: (eligMod.eligibilityCriteria || '').slice(0, 2500),
    markers: detectMarkers(combinedText),
    lineOfTherapy: detectLine(combinedText),
  }
}

async function main() {
  const retrievedAt = new Date().toISOString()
  await mkdir(OUT_DIR, { recursive: true })

  const mergedByNct = new Map()
  const sourceStatuses = []
  let rawTotal = 0

  for (const { query, sourceId } of QUERIES) {
    console.log(`Fetching "${query}" (${sourceId})...`)
    const { studies, totalCount, pages } = await fetchQuery(query)
    rawTotal += studies.length
    console.log(`  -> retrieved ${studies.length} studies (API totalCount=${totalCount}, pages=${pages})`)
    sourceStatuses.push({
      query,
      source_id: sourceId,
      state: 'ok',
      count: studies.length,
      fetched_at: retrievedAt,
      note: `API totalCount=${totalCount}, pages=${pages}`,
    })
    for (const s of studies) {
      const nctId = s?.protocolSection?.identificationModule?.nctId
      if (!nctId) continue
      const existing = mergedByNct.get(nctId)
      if (existing) {
        existing.sources.push(sourceId)
      } else {
        mergedByNct.set(nctId, { study: s, sources: [sourceId] })
      }
    }
  }

  const dedupedCount = mergedByNct.size
  const excludedReasons = {}
  let excludedCount = 0
  const records = []

  for (const { study, sources } of mergedByNct.values()) {
    const check = isExcludedHealthyOrVaccine(study)
    if (check.excluded) {
      excludedCount += 1
      excludedReasons[check.reason] = (excludedReasons[check.reason] || 0) + 1
      continue
    }
    records.push(normalizeStudy(study, sources, retrievedAt))
  }

  // 按招募活跃度与最近更新排序
  const statusRank = {
    RECRUITING: 1,
    NOT_YET_RECRUITING: 2,
    ENROLLING_BY_INVITATION: 3,
    ACTIVE_NOT_RECRUITING: 4,
    COMPLETED: 5,
  }
  records.sort((a, b) => {
    const ra = statusRank[a.status] ?? 9
    const rb = statusRank[b.status] ?? 9
    if (ra !== rb) return ra - rb
    return String(b.dates.lastUpdatePostedDate || '').localeCompare(String(a.dates.lastUpdatePostedDate || ''))
  })

  // 1. 写 trials.jsonl
  const jsonlPath = join(OUT_DIR, 'trials.jsonl')
  const jsonlContent = records.map((r) => JSON.stringify(r)).join('\n') + '\n'
  const jsonlBuf = Buffer.from(jsonlContent, 'utf8')
  await writeFile(jsonlPath, jsonlBuf)

  // 2. 写 trials.sqlite
  const sqlitePath = join(OUT_DIR, 'trials.sqlite')
  await rm(sqlitePath, { force: true })
  const db = new DatabaseSync(sqlitePath)
  db.exec(`
    CREATE TABLE trials (
      record_id TEXT PRIMARY KEY,
      merged_sources TEXT NOT NULL,
      source_id TEXT NOT NULL,
      title TEXT NOT NULL,
      study_type TEXT NOT NULL,
      sponsors TEXT NOT NULL,
      registry_numbers TEXT NOT NULL,
      dates TEXT NOT NULL,
      source_url TEXT NOT NULL,
      retrieved_at TEXT NOT NULL,
      status_note TEXT NOT NULL,
      snapshot_date TEXT NOT NULL,
      nct_id TEXT,
      status TEXT,
      phase TEXT,
      conditions TEXT,
      interventions TEXT,
      countries TEXT,
      has_china_site INTEGER,
      markers TEXT,
      line_of_therapy TEXT
    );
    CREATE TABLE source_statuses (
      query TEXT NOT NULL,
      source_id TEXT NOT NULL,
      state TEXT NOT NULL,
      count INTEGER,
      fetched_at TEXT,
      note TEXT,
      PRIMARY KEY (query, source_id)
    );
    CREATE INDEX idx_trials_status ON trials(status);
    CREATE INDEX idx_trials_china ON trials(has_china_site);
  `)

  const insertTrial = db.prepare(`
    INSERT INTO trials (
      record_id, merged_sources, source_id, title, study_type, sponsors,
      registry_numbers, dates, source_url, retrieved_at, status_note, snapshot_date,
      nct_id, status, phase, conditions, interventions, countries, has_china_site, markers, line_of_therapy
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertStatus = db.prepare(`
    INSERT INTO source_statuses (query, source_id, state, count, fetched_at, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  db.exec('BEGIN')
  for (const r of records) {
    insertTrial.run(
      r.recordId,
      JSON.stringify(r.mergedSources),
      r.sourceId,
      r.title,
      r.studyType,
      JSON.stringify(r.sponsor),
      JSON.stringify(r.registryNumbers),
      JSON.stringify(r.dates),
      r.sourceUrl,
      r.retrievedAt,
      r.statusNote,
      r.snapshotDate,
      r.nctId,
      r.status,
      r.phase,
      JSON.stringify(r.conditions),
      JSON.stringify(r.interventions),
      JSON.stringify(r.countries),
      r.hasChinaSite ? 1 : 0,
      JSON.stringify(r.markers),
      r.lineOfTherapy,
    )
  }
  for (const s of sourceStatuses) {
    insertStatus.run(s.query, s.source_id, s.state, s.count, s.fetched_at, s.note)
  }
  db.exec('COMMIT')
  db.close()

  const sqliteBuf = await import('node:fs/promises').then(({ readFile }) => readFile(sqlitePath))

  // 统计
  const byStatus = {}
  const byType = {}
  const byPhase = {}
  let chinaCount = 0
  let recruitingChinaCount = 0
  let recruitingCount = 0
  for (const r of records) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1
    byType[r.studyType] = (byType[r.studyType] || 0) + 1
    for (const ph of r.phases) byPhase[ph] = (byPhase[ph] || 0) + 1
    if (r.hasChinaSite) chinaCount += 1
    if (r.status === 'RECRUITING' || r.status === 'NOT_YET_RECRUITING') {
      recruitingCount += 1
      if (r.hasChinaSite) recruitingChinaCount += 1
    }
  }

  // 3. 写 SUMMARY.md
  const summaryLines = [
    '# 华氏巨球蛋白血症（WM / LPL）临床试验快照汇总',
    '',
    `- **快照日期**：${SNAPSHOT_DATE}`,
    `- **采集时间（UTC）**：${retrievedAt}`,
    `- **数据来源**：ClinicalTrials.gov API v2（\`https://clinicaltrials.gov/api/v2/studies\`）`,
    `- **核实声明**：本快照仅做客观登记整理与展示层粗筛对照，**所有登记状态均标为「未核实」，以 ClinicalTrials.gov 官方登记页与研究中心最新公告为准**。`,
    '',
    '## 1. 检索式与去重口径',
    '',
    '| 检索式（query.cond） | source_id | 拉取条数 | 状态 |',
    '|---|---|---:|---|',
    ...sourceStatuses.map((s) => `| \`${s.query}\` | \`${s.source_id}\` | ${s.count} | ${s.state} |`),
    '',
    `- 原始合集：${rawTotal} 条`,
    `- 按 NCT 编号去重后：${dedupedCount} 条`,
    `- 排除健康人群 / 预防性疫苗研究：${excludedCount} 条（明细：${JSON.stringify(excludedReasons)}）`,
    `- **最终入库快照条数**：**${records.length} 条**`,
    '',
    '## 2. 招募状态分布',
    '',
    '| 状态 | 中文 | 条数 |',
    '|---|---|---:|',
    ...Object.entries(byStatus)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `| \`${k}\` | ${STATUS_ZH[k] || k} | ${v} |`),
    '',
    `- 正在招募 / 尚未招募合计：**${recruitingCount} 条**`,
    `- 含中国（含港澳台）研究中心：**${chinaCount} 条**（其中招募中/尚未招募 **${recruitingChinaCount} 条**）`,
    '',
    '## 3. 研究类型与分期分布',
    '',
    `- 研究类型：${Object.entries(byType).map(([k, v]) => `${k} ${v} 条`).join('；')}`,
    `- 分期统计（一项研究可跨多期）：${Object.entries(byPhase).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join('；')}`,
    '',
    '## 4. 产物清单',
    '',
    '- `research/waldenstrom/trials.jsonl`：每行一条标准 JSON 记录（共 ' + records.length + ' 条）',
    '- `research/waldenstrom/trials.sqlite`：SQLite 只读查询库（含 `trials` 与 `source_statuses` 两表）',
    '- `research/waldenstrom/manifest.json`：SHA-256 校验清单与条数元数据',
    '- `research/waldenstrom/SUMMARY.md`：本汇总文档',
    '- `research/trials-snapshot.json`：面向工作台检索与 35 号三态匹配引擎的轻量快照',
    '',
  ]
  const summaryBuf = Buffer.from(summaryLines.join('\n'), 'utf8')
  const summaryPath = join(OUT_DIR, 'SUMMARY.md')
  await writeFile(summaryPath, summaryBuf)

  // 4. 写 manifest.json
  const manifest = {
    disease: '华氏巨球蛋白血症（Waldenström Macroglobulinemia / Lymphoplasmacytic Lymphoma）',
    slug: 'waldenstrom',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt,
    source: 'ClinicalTrials.gov API v2',
    recordCount: records.length,
    dbCount: records.length,
    sourceStatusRows: sourceStatuses.length,
    rawTotal,
    dedupedCount,
    excludedCount,
    excludedReasons,
    stats: {
      recruitingCount,
      chinaCount,
      recruitingChinaCount,
      byStatus,
      byType,
    },
    files: {
      'trials.jsonl': { sha256: sha256(jsonlBuf), bytes: jsonlBuf.length },
      'trials.sqlite': { sha256: sha256(sqliteBuf), bytes: sqliteBuf.length },
      'SUMMARY.md': { sha256: sha256(summaryBuf), bytes: summaryBuf.length },
    },
  }
  await writeFile(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')

  // 5. 写 research/trials-snapshot.json
  const snapshotJson = {
    disease: '华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL）',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt,
    source: 'ClinicalTrials.gov API v2',
    verificationNote: '所有临床试验登记状态均标为「未核实」，以官方登记页为准；符合度展示仅作粗筛参考，不是入组资格。',
    totalCount: records.length,
    recruitingCount,
    chinaCount,
    recruitingChinaCount,
    queries: QUERIES.map((q) => q.query),
    studies: records.map((r) => ({
      nctId: r.nctId,
      recordId: r.recordId,
      title: r.briefTitle,
      officialTitle: r.title,
      status: r.status,
      statusLabel: r.statusLabel,
      studyType: r.studyType,
      phase: r.phase,
      phases: r.phases,
      conditions: r.conditions,
      interventions: r.interventions,
      sponsor: r.sponsor[0] || '',
      countries: r.countries,
      chinaCities: r.chinaCities,
      hasChinaSite: r.hasChinaSite,
      enrollment: r.enrollment,
      sex: r.sex,
      minAge: r.minAge,
      maxAge: r.maxAge,
      startDate: r.dates.startDate,
      completionDate: r.dates.completionDate,
      lastUpdateDate: r.dates.lastUpdatePostedDate,
      markers: r.markers,
      lineOfTherapy: r.lineOfTherapy,
      briefSummary: r.briefSummary,
      sourceUrl: r.sourceUrl,
      statusNote: r.statusNote,
      snapshotDate: r.snapshotDate,
    })),
  }
  await writeFile(SNAPSHOT_JSON_PATH, JSON.stringify(snapshotJson, null, 2) + '\n', 'utf8')

  console.log(`\n✓ Done: ${records.length} trials saved (recruiting=${recruitingCount}, china=${chinaCount}, excluded=${excludedCount})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
