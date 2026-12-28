import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

for (const mode of ['signed-in', 'sign-in', 'cancel', 'still-invalid']) {
  test('setup login flow: ' + mode, (t) => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'setup-'))
    t.after(() => fs.rmSync(home, { recursive: true }))
    const mock = (name, script) => fs.writeFileSync(path.join(home, name),
      '#!/bin/bash\necho "' + name + ' $*" >> "$HOME/calls"\n' + script, { mode: 0o700 })
    mock('node', 'exit 0')
    mock('devbox', `
      case "$*" in
        "auth check-login --help") exit 0 ;;
        "auth check-login") test "$MODE" = signed-in || test -f "$HOME/auth" ;;
        "login --browser=false")
          test "$MODE" != cancel || exit 1
          if test "$MODE" = sign-in; then touch "$HOME/auth"; fi ;;
        *) exit 2 ;;
      esac`)
    const result = spawnSync('bash', ['scripts/setup.sh', 'existing'], {
      env: { HOME: home, PATH: home + ':/usr/bin:/bin', MODE: mode, CHROMIUM: '/bin/true' },
      encoding: 'utf8',
    })
    const calls = fs.readFileSync(path.join(home, 'calls'), 'utf8')
    const success = ['signed-in', 'sign-in'].includes(mode)
    assert.equal(result.status === 0, success, result.stderr)
    assert.equal(calls.includes('login --browser=false'), mode !== 'signed-in')
    assert.equal(calls.includes('provision.mjs existing'), success)
    assert.doesNotMatch(calls, /session.mjs start|provision.mjs create/)
  })
}
