import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeApiBase, validateApiBase, buildApiUrl, guardStartupApiBase, detectForm } from '../lib/api-base.js'

test('apiBase 规范化与双形态识别（小华宝 WaldPal）', () => {
  assert.equal(normalizeApiBase(''), '')
  assert.equal(normalizeApiBase('/'), '')
  assert.equal(normalizeApiBase('/api/waldenstrom/'), '/api/waldenstrom')
  assert.equal(detectForm(''), 'standalone')
  assert.equal(detectForm('/api/waldenstrom'), 'hosted')
})

test('apiBase 禁止完整 URL 与以 /api 结尾的双重 /api/api', () => {
  assert.equal(validateApiBase('http://127.0.0.1:7831').ok, false)
  assert.equal(validateApiBase('/api').ok, false)
  assert.equal(validateApiBase('/waldenstrom/api').ok, false)
  assert.equal(validateApiBase('/api/waldenstrom').ok, true)
  assert.equal(buildApiUrl('/api/waldenstrom', '/api/bootstrap'), '/api/waldenstrom/api/bootstrap')
  assert.equal(guardStartupApiBase('/api').ok, false)
  assert.equal(guardStartupApiBase('/api/waldenstrom').ok, true)
})
