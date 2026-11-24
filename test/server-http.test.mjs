import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone, resolveStatic, checkDataDir, injectTokens } from '../dsh/server.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const PUBLIC = join(ROOT, 'public')

async function startTestServer() {
  const dir = mkdtempSync(join(tmpdir(), 'wm-http-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '',
    publicDir: PUBLIC,
    services: {
      version: '0.1.0',
      displayVersion: 'v0.1.0',
      buildDate: '2026-11-24',
      capabilities: ['bootstrap', 'health', 'data-root', 'subjects', 'records', 'trials'],
      bootstrap: () => wb.bootstrap(),
      trialMatch: (kw) => wb.trialMatch(kw),
      dataRoot: () => wb.dataRoot,
      setDataRoot: (d) => wb.setDataRoot(d),
      listSubjects: () => wb.listSubjects(),
      createSubject: (i) => wb.createSubject(i),
      deleteSubject: (k) => wb.deleteSubject(k),
      addRecord: (i) => wb.addRecord(i),
    },
  })
  const server = await serveStandalone({ port: 0, handler })
  const port = server.address().port
  return {
    base: `http://127.0.0.1:${port}`,
    dir,
    close: () => new Promise((r) => { wb.close(); server.close(() => { rmSync(dir, { recursive: true, force: true }); r() }) }),
  }
}

test('GET /api/health、/api/bootstrap 与 /api/trials（569 条真实快照）返回 200', async () => {
  const srv = await startTestServer()
  try {
    const h = await fetch(srv.base + '/api/health').then((r) => r.json())
    assert.equal(h.ok, true)
    assert.equal(h.version, '0.1.0')
    const b = await fetch(srv.base + '/api/bootstrap').then((r) => r.json())
    assert.equal(b.profiles.length, 2)
    assert.equal(b.METRIC_DEFS.length, 8)
    const t = await fetch(srv.base + '/api/trials?keyword=Zanubrutinib').then((r) => r.json())
    assert.equal(t.available, true)
    assert.equal(t.total, 569)
    assert.ok(t.records.length > 0)
  } finally {
    await srv.close()
  }
})

test('checkDataDir 拒绝非法目录与 resolveStatic 拦截路径穿越', () => {
  assert.equal(checkDataDir('/Users/alice').ok, false)
  assert.equal(checkDataDir('/Users/alice/Desktop').ok, false)
  assert.equal(checkDataDir('/Users/alice/Downloads').ok, false)
  assert.equal(checkDataDir('/tmp/wm').ok, false)
  assert.equal(checkDataDir('/Users/alice/Documents/waldenstrom-data').ok, true)
  assert.equal(resolveStatic(PUBLIC, '/../../package.json'), null)
  assert.equal(resolveStatic(PUBLIC, '/index.html\0.png'), null)
  assert.ok(resolveStatic(PUBLIC, '/index.html')?.endsWith('index.html'))
  assert.equal(injectTokens('a=__API_BASE__ v=__VERSION_DISPLAY__', { apiBase: '/api/waldenstrom', displayVersion: 'v0.1.0' }), 'a=/api/waldenstrom v=v0.1.0')
})
