import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, bootstrapForExit, readDerivedStatus } from '../lib/db.mjs'

test('私密记录三出口隔离（dashboard / export / ai 强制过滤 is_private=1）', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    const full = readBootstrap(db)
    const profBFull = full.profiles.find((p) => p.id === 'B')
    assert.ok(profBFull.feelings.some((f) => f.private))

    for (const exit of ['dashboard', 'export', 'ai']) {
      const stripped = bootstrapForExit(db, exit)
      const profB = stripped.profiles.find((p) => p.id === 'B')
      assert.equal(profB.feelings.length, 0, `${exit} 出口不得包含私密感受`)
      assert.ok(profB.privateCount >= 1)
    }

    const derived = readDerivedStatus(db, 'B', '2026-11-24')
    assert.equal(derived.latestIgm, 14.2)
    assert.equal(derived.latestHb, 124)
    assert.equal(derived.latestViscosity, 1.8)
    assert.ok(derived.privateCount >= 1)
  } finally {
    closeStore(db)
  }
})
