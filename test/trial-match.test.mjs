import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const code = readFileSync(join(ROOT, 'prototypes/v0.1/trial-match.js'), 'utf8')
const box = { window: {} }
box.globalThis = box.window
runInNewContext(code, box)
const TM = box.window.WaldenstromTrialMatch

test('临床试验粗筛纯函数：WM 正常匹配 + 健康人群/预防性疫苗硬性排除（pct: 0）', () => {
  const wmTrial = {
    title: 'Phase 1/2 Study of BTK Degrader BGB-16673 in Chinese Patients With Waldenström Macroglobulinemia',
    conditions: ['Waldenström Macroglobulinemia', 'Lymphoplasmacytic Lymphoma'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    isWmSpecific: true,
  }
  const sc1 = TM.score(TM.items(wmTrial, { type: 'interventional', region: 'china', subtype: 'wm_btki_rr' }))
  assert.ok(sc1.pct >= 75)
  assert.equal(sc1.tier, '字段都对得上')

  const healthyTrial = {
    title: 'Phase 1 Safety and Immunogenicity Study of Preventive Vaccine in Healthy Adult Volunteers',
    conditions: ['Healthy Volunteers', 'Waldenström Macroglobulinemia'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
  }
  const sc2 = TM.score(TM.items(healthyTrial, { type: 'interventional', region: 'china', subtype: 'all' }))
  assert.equal(sc2.pct, 0)
  assert.equal(sc2.tier, '硬性条件不满足')

  const nonWm = {
    title: 'Study of Drug X in Glioblastoma Patients',
    conditions: ['Glioblastoma'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
  }
  const sc3 = TM.score(TM.items(nonWm, { type: 'all', region: 'all', subtype: 'all' }))
  assert.equal(sc3.pct, 0)
  assert.equal(sc3.tier, '硬性条件不满足')
})
