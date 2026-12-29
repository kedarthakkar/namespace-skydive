import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'

const source = fs.readFileSync('scripts/install-devbox.sh', 'utf8')

function fixture(t, arch = 'x86_64') {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-cli-'))
  t.after(() => fs.rmSync(home, { recursive: true, force: true }))
  const file = (name) => path.join(home, name)
  const bin = file('.local/bin/devbox')
  const script = file('install.sh')
  const executable = (name, body) =>
    fs.writeFileSync(file(name), '#!/bin/bash\n' + body, { mode: 0o700 })
  executable('uname', 'if [[ $1 == -s ]]; then echo Linux; else echo "$ARCH"; fi')
  executable('curl', `
    [[ ! -v NAMESPACE_SKYDIVE_TOKEN_JSON ]] || exit 99
    echo "$*" >> "$HOME/downloads"
    echo 'private-url?signature=secret' >&2
    case "$REPLY_CODE" in
      proxy) echo '302 403 https://release-assets.githubusercontent.com/object?sig=secret'; exit 56 ;;
      404) echo '404 200 https://github.com/path?sig=secret'; exit 22 ;;
      timeout) echo '000 000 https://github.com/path?sig=secret'; exit 28 ;;
    esac
    cp "$HOME/test.tgz" archive.tgz
    echo '200 200 https://release-assets.githubusercontent.com/object?sig=secret'
  `)
  fs.mkdirSync(file('fixture'))
  fs.writeFileSync(file('fixture/devbox'), 'test binary')
  execFileSync('tar', ['czf', file('test.tgz'), '-C', file('fixture'), 'devbox'])
  const sha = createHash('sha256').update(fs.readFileSync(file('test.tgz'))).digest('hex')
  fs.writeFileSync(script, source)
  const run = (reply = 'ok') =>
    spawnSync('bash', [script], {
      encoding: 'utf8',
      env: {
        HOME: home,
        PATH: home + ':/usr/bin:/bin',
        ARCH: arch,
        REPLY_CODE: reply,
        NAMESPACE_SKYDIVE_TOKEN_JSON: 'test-secret',
      },
    })
  return { file, bin, run, script, sha }
}

for (const [code, reason] of [
  ['proxy', /release-assets\.githubusercontent\.com .*proxy CONNECT HTTP 403/],
  ['404', /github\.com .*HTTP 404/],
  ['timeout', /transfer failed, curl 28/],
]) {
  test('Devbox download identifies ' + code + ' without leaking redirect details', (t) => {
    const { run, bin } = fixture(t)
    const r = run(code)
    assert.equal(r.status, 1)
    assert.match(r.stderr, reason)
    assert.doesNotMatch(r.stdout + r.stderr, /secret|signature|not found/)
    assert.deepEqual(fs.readdirSync(path.dirname(bin)), [])
  })
}

test('an untrusted but valid archive cannot install Devbox', (t) => {
  const { run, bin } = fixture(t)
  const r = run()
  assert.equal(r.status, 1)
  assert.match(r.stderr, /SHA-256 mismatch/)
  assert.equal(fs.existsSync(bin), false)
})

for (const [machine, arch] of [['x86_64', 'amd64'], ['aarch64', 'arm64']]) {
  test('install verified ' + arch + ' archive once without a checksum host', (t) => {
    const { run, file, bin, script, sha } = fixture(t, machine)
    // Trust only this local test archive in a disposable copy of the installer.
    fs.writeFileSync(script, source.replace(/sha=[a-f0-9]{64}/g, 'sha=' + sha))
    const first = run()
    assert.equal(first.status, 0, first.stderr)
    assert.equal(fs.readFileSync(bin, 'utf8'), 'test binary')
    fs.accessSync(bin, fs.constants.X_OK)
    assert.equal(run('proxy').status, 0)
    const downloads = fs.readFileSync(file('downloads'), 'utf8').trim().split('\n')
    assert.equal(downloads.length, 1)
    assert.ok(downloads[0].endsWith(
      'https://github.com/namespacelabs/devbox/releases/download/v0.0.216/devbox_0.0.216_linux_' +
        arch + '.tar.gz',
    ))
  })
}

test('unsupported operators fail before download', (t) => {
  const { run, file } = fixture(t, 'i686')
  const r = run()
  assert.equal(r.status, 1)
  assert.match(r.stderr, /requires a Linux/)
  assert.equal(fs.existsSync(file('downloads')), false)
})
