import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { begin, reserve } from '../scripts/ledger.mjs'

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  begin(dir, 'mac', 'boot', 'Private request')
  return dir
}

test('draft never stores the prompt', (t) => {
  const dir = setup(t)
  assert.ok(!fs.readFileSync(dir + '/task', 'utf8').includes('Private request'))
  assert.throws(() => begin(dir, 'mac', 'boot', 'duplicate'))
})
test('crash before ledger update blocks another Enter', (t) => {
  const dir = setup(t)
  assert.equal(reserve(dir, 'mac', 'boot').phase, 'uncertain')
  assert.throws(() => reserve(dir, 'mac', 'boot'))
})
test('never submit a draft to a different machine or boot', (t) => {
  const dir = setup(t)
  assert.throws(() => reserve(dir, 'other', 'boot'))
  assert.throws(() => reserve(dir, 'mac', 'reboot'))
  assert.ok(!fs.existsSync(dir + '/sent'))
})

import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
test('private handoff blocks desktop access before querying Namespace', (t) => {
  const home = setup(t)
  const cwd = fileURLToPath(new URL('..', import.meta.url))
  const run = (...args) =>
    spawnSync(process.execPath, args, {
      env: { HOME: home, PATH: process.env.PATH },
      encoding: 'utf8',
      cwd,
      timeout: 5000,
    })
  assert.equal(run('scripts/session.mjs', 'handoff').status, 0)
  const probe = () =>
    run(
      '--input-type=module',
      '-e',
      "import {running} from './scripts/state.mjs'; await running()",
    )
  assert.match(probe().stderr, /Private login in progress/)
  assert.equal(run('scripts/session.mjs', 'resume', 'user-confirmed').status, 0)
  assert.match(probe().stderr, /no binding/)
})

test('installer and reopen share a pinned signing requirement', () => {
  const script = fs.readFileSync(new URL('../scripts/install-mac.sh', import.meta.url), 'utf8')
  const requirement = script.match(/codesign --verify --deep --strict -R='([^']+)'/)
  assert.ok(requirement)
  assert.equal(requirement[1], 'anchor apple generic and identifier "com.openai.codex" and certificate leaf[subject.OU] = "2DC432GLL2"')
  assert.ok(script.includes('spctl --assess --type execute'))
  assert.ok(script.indexOf('hdiutil verify') < script.indexOf('hdiutil attach'))
})
