import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FILES, expected, OUT } from '../scripts/migrate-public.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('public/ 10 件与 prototypes/v0.1 定点移植严格一致，且使用 window.WALDENSTROM_APP', () => {
  for (const f of FILES) {
    const actual = readFileSync(join(OUT, f), 'utf8')
    assert.equal(actual, expected(f), `public/${f} 与定点移植产物不一致`)
  }
  const appJs = readFileSync(join(ROOT, 'public/app.js'), 'utf8')
  assert.ok(appJs.includes('window.WALDENSTROM_APP'))
  assert.ok(appJs.includes('[waldpal]'))
})
