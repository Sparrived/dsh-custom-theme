import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

// Run against the installed, ASAR-aware DSH runtime, never the user's profile.
const { DSH_INSTALL_DIR, DSH_NODE_EXECUTABLE, DEP_TEST_ROOT } = process.env
test('DSH → pi-ai → localhost: speed preferences and session isolation', {
  skip: !DSH_INSTALL_DIR && 'Run from a DSH shell to test the installed adapter',
}, async t => {
  const home = await mkdtemp(join(tmpdir(), 'dct-wire-'))
  t.after(() => rm(home, { recursive: true, force: true }))
  const worker = join(import.meta.dirname, '../test-support/service-tier-wire.mjs')
  const result = spawnSync(DSH_NODE_EXECUTABLE || process.execPath, [worker], {
    cwd: home, encoding: 'utf8', timeout: 45000,
    env: { ELECTRON_RUN_AS_NODE: '1', DSH_INSTALL_DIR, DSH_HOME: home, SystemRoot: process.env.SystemRoot,
      DEP_TEST_ROOT: DEP_TEST_ROOT && resolve(DEP_TEST_ROOT) },
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0, result.stderr || result.stdout)
  t.diagnostic(result.stdout.trim())
})
