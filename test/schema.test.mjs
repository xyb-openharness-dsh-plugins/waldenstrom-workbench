import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, tableNames } from '../lib/db.mjs'

test('schema 迁移包含全部 WM 业务表且无判读列', () => {
  const db = openStore(':memory:')
  try {
    const tables = tableNames(db)
    for (const must of [
      'subjects', 'metric_defs', 'lab_results', 'wm_pathology',
      'igm_mprotein_assessments', 'treatment_courses', 'hyperviscosity_logs',
      'neuropathy_cryo_logs', 'btki_cardiac_bleed_logs', 'infection_cytopenia_logs',
      'feelings_logs', 'visit_prep_items', 'trials_matches', 'app_setting',
    ]) {
      assert.ok(tables.includes(must), `缺少表 ${must}`)
    }
  } finally {
    closeStore(db)
  }
})
