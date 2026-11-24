import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveMineruToken, importFiles, enqueue, parseJob, extractObservationCandidates } from '../dsh/mineru.js'

test('MinerU Token 解析优先级（密钥文件优先于环境变量）与 WM 指标本机抽取', () => {
  const fromFile = resolveMineruToken({
    readFileFn: () => 'file-secret-1234',
    env: { MINERU_TOKEN: 'env-secret-9999' },
  })
  assert.equal(fromFile.source, 'file')
  assert.equal(fromFile.token, 'file-secret-1234')

  const fromEnv = resolveMineruToken({
    readFileFn: () => null,
    env: { MINERU_TOKEN: 'env-secret-9999' },
  })
  assert.equal(fromEnv.source, 'env')

  const batch = importFiles([
    { name: 'report.pdf', size: 1024 },
    { name: 'lab.txt', size: 200 },
    { name: 'malware.exe', size: 100 },
  ])
  assert.equal(batch.accepted.length, 2)
  assert.equal(batch.rejected.length, 1)

  const q = enqueue(batch)
  const pdfJob = q.jobs.find((j) => j.file === 'report.pdf')
  assert.equal(parseJob(pdfJob, { token: null }).status, 'needsSetup')

  const text = '2026-11-20 复查报告\n血清IgM: 14.2 g/L\n血浆黏滞度: 1.8 cP\n血红蛋白: 124 g/L\nβ2-微球蛋白: 2.18 mg/L'
  const cands = extractObservationCandidates(text)
  assert.equal(cands.length, 4)
  assert.deepEqual(cands.map((c) => c.payload.metricCode), ['IGM', 'VISCOSITY', 'HB', 'BETA2M'])
})
