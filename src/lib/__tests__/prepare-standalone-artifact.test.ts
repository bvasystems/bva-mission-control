import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'

const fixtures: string[] = []

async function put(root: string, relativePath: string, content: string) {
  const target = path.join(root, relativePath)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, content)
}

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

describe('prepare standalone artifact', () => {
  it('copies Next static assets and public files into the standalone bundle', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'mission-control-artifact-'))
    fixtures.push(root)

    await put(root, '.next/standalone/server.js', 'server')
    await put(root, '.next/standalone/src/lib/schema.sql', 'schema')
    await put(
      root,
      '.next/standalone/ops/templates/openclaw-gateway@.service',
      'service',
    )
    await put(root, '.next/static/css/app.css', 'body { color: red; }')
    await put(root, 'public/brand/logo.png', 'png-fixture')

    const script = path.resolve(process.cwd(), 'scripts/prepare-standalone-artifact.mjs')
    const result = spawnSync(process.execPath, [script], {
      cwd: root,
      encoding: 'utf8',
    })

    expect(result.status, result.stderr).toBe(0)
    await expect(
      readFile(path.join(root, '.next/standalone/.next/static/css/app.css'), 'utf8'),
    ).resolves.toBe('body { color: red; }')
    await expect(
      readFile(path.join(root, '.next/standalone/public/brand/logo.png'), 'utf8'),
    ).resolves.toBe('png-fixture')
  })
})
