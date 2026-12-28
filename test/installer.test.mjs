import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const installer = fileURLToPath(new URL('../scripts/install-mac.sh', import.meta.url))
const current = 'namespace-skydive'
const legacy = 'SkydiveTest'

for (const [label, dirs, expected] of [
  ['current', [current], current],
  ['legacy', [legacy], legacy],
  ['prefer current', [legacy, current], current],
  ['missing', [], null],
]) {
  test('reopen without downloading: ' + label, (t) => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-home-'))
    t.after(() => fs.rmSync(home, { recursive: true }))
    for (const dir of dirs)
      fs.mkdirSync(path.join(home, 'workspaces', dir, 'ChatGPT.app'), { recursive: true })
    const result = spawnSync('bash', ['-c', `
      sw_vers() { echo 26.1; }
      uname() { echo arm64; }
      codesign() { echo Identifier=mock; }
      spctl() { echo assessed; }
      open() { echo "opened $1"; }
      curl() { echo download; return 1; }
      source "$0" --reopen
    `, installer], { env: { HOME: home, PATH: process.env.PATH }, encoding: 'utf8' })
    assert.doesNotMatch(result.stdout, /download/)
    if (expected) {
      assert.equal(result.status, 0, result.stderr)
      assert.ok(result.stdout.includes('assessed\nopened ' + path.join(home, 'workspaces', expected, 'ChatGPT.app')))
    } else {
      assert.equal(result.status, 1)
      assert.match(result.stderr, /ChatGPT.app missing/)
    }
  })
}
