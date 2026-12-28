import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

function fixture(t, mode) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'setup-'))
  t.after(() => fs.rmSync(home, { recursive: true }))
  const mock = (name, script) =>
    fs.writeFileSync(
      path.join(home, name),
      '#!/bin/bash\necho "' + name + ' $*" >> "$HOME/calls"\n' + script,
      { mode: 0o700 },
    )
  mock(
    'node',
    'if [[ $1 == scripts/login.mjs ]]; then exec "$REAL_NODE" "$@"; fi',
  )
  mock(
    'devbox',
    `
    case "$*" in
      "auth check-login --help") exit 0 ;;
      "auth check-login") test "$MODE" = signed-in || test -f "$HOME/auth" ;;
      "login --browser=false")
        case "$MODE" in
          cancel) exit 1 ;;
          still-invalid) exit 0 ;;
          early-timeout) echo "HTTP 524" >&2; exit 1 ;;
          invalid) echo 'https://wrong.invalid/login'; echo 'Verification code: ABCD-EFGH'; exit 1 ;;
          mismatch) echo 'https://cloud.namespace.so/login/workspace?code=AAAA-BBBB'; echo 'Verification code: ABCD-EFGH'; exit 1 ;;
        esac
        echo "never-echo-this-noise" >&2
        echo "  https://cloud.namespace.so/login/workspace?id=fake&code=ABCD-EFGH" >&2
        printf "Verification code: ABCD-" >&2
        sleep 0.05
        echo "EFGH" >&2
        for n in {1..200}; do
          if test -f "$HOME/decision"; then
            if [[ $MODE == timeout ]]; then echo "HTTP 524: error code: 524" >&2; exit 1; fi
            touch "$HOME/auth"
            exit 0
          fi
          sleep 0.05
        done
        exit 1 ;;
      *) exit 2 ;;
    esac`,
  )
  return {
    run: (...args) =>
      spawnSync('bash', ['scripts/setup.sh', 'existing', ...args], {
        env: {
          HOME: home,
          PATH: home + ':/usr/bin:/bin',
          MODE: mode,
          REAL_NODE: process.execPath,
          CHROMIUM: '/bin/true',
        },
        encoding: 'utf8',
        timeout: 15000,
      }),
    calls: () => fs.readFileSync(path.join(home, 'calls'), 'utf8'),
    state: () =>
      fs.readFileSync(
        path.join(home, '.local/state/namespace-skydive/namespace-login'),
        'utf8',
      ),
    release: () => fs.writeFileSync(path.join(home, 'decision'), 'ready'),
  }
}

for (const mode of [
  'signed-in',
  'cancel',
  'still-invalid',
  'invalid',
  'mismatch',
  'early-timeout',
]) {
  test('setup login flow: ' + mode, (t) => {
    const { run, calls } = fixture(t, mode)
    const result = run()
    const success = mode === 'signed-in'
    assert.equal(result.status, success ? 0 : 1, result.stderr)
    assert.equal(calls().includes('login --browser=false'), !success)
    assert.equal(calls().includes('provision.mjs existing'), success)
    assert.doesNotMatch(calls(), /session.mjs start|provision.mjs create/)
    assert.doesNotMatch(
      result.stdout + result.stderr,
      /ABCD-EFGH|wrong.invalid/,
    )
    if (mode === 'early-timeout') assert.match(result.stderr, /524/)
  })
}

for (const mode of ['approve', 'timeout']) {
  test('return link before waiting, then ' + mode, (t) => {
    const { run, state, release, calls } = fixture(t, mode)
    const first = run()
    assert.equal(first.status, 42, first.stderr)
    assert.match(first.stdout, /NAMESPACE_LOGIN_PENDING/)
    assert.match(
      first.stdout,
      /https:\/\/cloud\.namespace\.so\/login\/workspace\?id=fake&code=ABCD-EFGH/,
    )
    assert.match(first.stdout, /Verification code: ABCD-EFGH/)
    assert.match(first.stdout, /setup.sh existing --wait/)
    assert.doesNotMatch(first.stdout + first.stderr, /never-echo/)
    assert.doesNotMatch(state(), /fake|ABCD|never-echo/)
    assert.equal(JSON.parse(state()).result, 'waiting')
    assert.doesNotMatch(calls(), /provision.mjs/)
    assert.match(run().stderr, /already started/)
    release()
    const end = run('--wait')
    assert.equal(end.status, mode === 'approve' ? 0 : 1, end.stderr)
    if (mode === 'timeout') assert.match(end.stderr, /HTTP 524/)
    assert.equal(calls().match(/devbox login --browser=false/g)?.length, 1)
    assert.equal(calls().includes('provision.mjs existing'), mode === 'approve')
    assert.doesNotMatch(calls(), /session.mjs start|provision.mjs create/)
  })
}
test('waiting without a pending login never starts one', (t) => {
  const { run, calls } = fixture(t, 'cancel')
  assert.equal(run('--wait').status, 1)
  assert.doesNotMatch(calls(), /login --browser=false|provision.mjs/)
})
