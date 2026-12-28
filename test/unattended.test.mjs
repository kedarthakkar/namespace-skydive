import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { runBudget } from '../scripts/policy.mjs'

const limits = {
  NAMESPACE_SKYDIVE_LIMIT_CENTS: '100',
  NAMESPACE_SKYDIVE_RATE_CENTS: '5',
}

test('standing compute limit is per run and the request may only lower it', () => {
  assert.deepEqual(runBudget(limits, 300), { cap: 400, rate: 5 })
  assert.deepEqual(runBudget(limits, 300, '50'), { cap: 350, rate: 5 })
  assert.deepEqual(runBudget(limits, 300, '200'), { cap: 400, rate: 5 })
  for (const bad of [
    undefined,
    '',
    '-1',
    '0',
    '0.1',
    '0x11',
    '1e3',
    'Infinity',
  ]) {
    for (const key of Object.keys(limits))
      assert.throws(() => runBudget({ ...limits, [key]: bad }, 0))
  }
  assert.throws(() => runBudget(limits, 10, '19'))
  assert.throws(() => runBudget(limits, Number.MAX_SAFE_INTEGER))
})

const key = 'NAMESPACE_SKYDIVE_TOKEN_JSON'
const fake = JSON.stringify({ session_token: 'unit-test-value' })
function sandbox(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'private-sky-'))
  t.after(() => fs.rmSync(home, { recursive: true, force: true }))
  const env = {
    HOME: home,
    PATH: home + ':' + process.env.PATH,
    ...limits,
    NAMESPACE_SKYDIVE_UNATTENDED: '1',
  }
  const run = (args, extra = {}) =>
    spawnSync(process.execPath, args, {
      env: { ...env, ...extra },
      encoding: 'utf8',
      timeout: 12000,
    })
  return { home, env, run }
}

test('runtime credential stays private, survives a separate watchdog and leaves the normal CLI home alone', (t) => {
  const { home, run } = sandbox(t)
  const sentinel = path.join(home, '.config/ns/token.json')
  fs.mkdirSync(path.dirname(sentinel), { recursive: true })
  fs.writeFileSync(sentinel, 'unchanged')
  const check = run(
    [
      '--input-type=module',
      '-e',
      `
    import {cliEnvironment,tokenSource,watchdogEnvironment} from './scripts/credentials.mjs'
    import assert from 'node:assert/strict'
    import fs from 'node:fs'
    const child = cliEnvironment()
    assert.ok(!( '${key}' in process.env))
    assert.ok(!( '${key}' in child))
    const file = child.NSC_TOKEN_FILE
    assert.equal(file, child.HOME + '/.config/ns/token.json')
    assert.equal(fs.statSync(file).mode & 0o777,0o600)
    assert.equal(fs.statSync(child.HOME).mode & 0o777,0o700)
    assert.equal(fs.readFileSync(file,'utf8'),watchdogEnvironment()['${key}'])
    import {execFileSync} from 'node:child_process'
    const watchdogHome = execFileSync(process.execPath, ['--input-type=module','-e',
      "import {cliEnvironment} from './scripts/credentials.mjs'; console.log(cliEnvironment().HOME)"
    ],{env:watchdogEnvironment(),encoding:'utf8'}).trim()
    assert.notEqual(watchdogHome,child.HOME)
    assert.ok(!fs.existsSync(watchdogHome))
    assert.ok(fs.existsSync(file))
    await tokenSource()
    assert.equal(process.env.NSC_TOKEN_FILE,'/missing')
    console.log(child.HOME)
  `,
    ],
    { [key]: fake, NSC_TOKEN_FILE: '/missing' },
  )
  assert.equal(check.status, 0, check.stderr)
  assert.equal(fs.readFileSync(sentinel, 'utf8'), 'unchanged')
  assert.match(check.stdout, /^\/dev\/shm\/namespace-skydive-/)
  assert.ok(!fs.existsSync(check.stdout.trim()))
  assert.doesNotMatch(check.stdout + check.stderr, /unit-test-value/)
})

test('bad credentials and missing login fail before compute or browser prompts', (t) => {
  const { env, home } = sandbox(t)
  fs.writeFileSync(
    path.join(home, 'devbox'),
    `#!/bin/sh
    test -z "$NAMESPACE_SKYDIVE_TOKEN_JSON" || exit 77
    echo "$*" >> "${home}/calls"
    test "$*" = 'auth check-login --help'
  `,
    { mode: 0o700 },
  )
  for (const extra of [
    {},
    { [key]: '' },
    { [key]: 'unit-test-value' },
    { [key]: '{}' },
    { [key]: fake },
  ]) {
    const r = spawnSync('bash', ['scripts/setup.sh', 'unattended'], {
      env: { ...env, ...extra },
      encoding: 'utf8',
      timeout: 12000,
    })
    assert.equal(r.status, 1, r.stderr)
    assert.match(r.stderr, /Unattended preflight failed/)
    assert.doesNotMatch(
      r.stdout + r.stderr,
      /unit-test-value|NAMESPACE_LOGIN_PENDING/,
    )
  }
  const calls = fs.readFileSync(path.join(home, 'calls'), 'utf8')
  assert.doesNotMatch(calls, /--browser|activate|create/)
  assert.match(calls, /auth check-login\n/)
  assert.ok(
    !fs.existsSync(path.join(home, '.local/state/namespace-skydive/budget')),
  )
})

test('unattended mode refuses creation, manual binding, interactive sign-in and unbudgeted startup', (t) => {
  const { run } = sandbox(t)
  for (const args of [
    ['provision', 'create'],
    ['provision', 'bind', 'other'],
    ['login', '--start'],
    ['session', 'adopt'],
    ['session', 'start', '500', '1'],
  ]) {
    const [script, ...rest] = args
    const r = run(['scripts/' + script + '.mjs', ...rest], { [key]: fake })
    assert.equal(r.status, 1)
    assert.match(r.stderr, /unattended/)
    assert.doesNotMatch(
      r.stdout + r.stderr,
      /unit-test-value|NAMESPACE_LOGIN_PENDING/,
    )
  }
})

test('prepare installs without using an account or starting a login', (t) => {
  const { home, env } = sandbox(t)
  for (const command of ['devbox', 'node']) {
    fs.writeFileSync(
      path.join(home, command),
      `#!/bin/bash
      if [[ -v NAMESPACE_SKYDIVE_TOKEN_JSON ]]; then exit 77; fi
      echo "$*" >> "$HOME/calls"
    `,
      { mode: 0o700 },
    )
  }
  const result = spawnSync('bash', ['scripts/setup.sh', 'prepare'], {
    env: { ...env, [key]: fake, CHROMIUM: '/bin/true' },
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /Dependencies ready/)
  assert.doesNotMatch(
    fs.readFileSync(path.join(home, 'calls'), 'utf8'),
    /auth check-login\n|--browser|provision.mjs|session.mjs/,
  )
})
