import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync, spawnSync } from 'node:child_process'
import { inputSequence, probe } from '../scripts/input.mjs'
import { captures } from '../scripts/captures.mjs'
import { classify } from '../scripts/policy.mjs'

test('a focus probe selects only the marker and never presses Enter', async () => {
  const events = []
  await probe({
    keyboard: {
      type: (text) => events.push(text),
      press: (key) => events.push(key),
    },
    waitForTimeout: () => {},
  })
  assert.deepEqual(events, ['sky', 'Meta+a'])
})

test('a dropped probe can be abandoned before drafting', () => {
  const first = inputSequence()
  first('probe')
  first('snap')
  first('key', 'Escape')
  assert.throws(() => first('draft'))
  const second = inputSequence()
  assert.throws(() => second('draft'))
  second('probe')
  second('draft')
  second('key', 'Meta+a')
  second('snap')
  second('key', 'ArrowRight')
  second('submit', 'verified')
  assert.throws(() => second('submit', 'verified'))
})

for (const next of ['click', 'open', 'drag', 'key', 'reconnect']) {
  test('review is invalidated by ' + next, () => {
    const seq = inputSequence()
    seq('probe')
    seq('draft')
    seq('key', 'Meta+a')
    seq('key', 'ArrowRight')
    if (next !== 'reconnect') seq(next, 'Tab')
    const active = next === 'reconnect' ? inputSequence() : seq
    assert.throws(() => active('submit', 'verified'))
  })
}
test('a draft alone cannot be submitted without reviewing selection and caret', () => {
  for (const key of [undefined, 'Meta+a', 'ArrowRight']) {
    const seq = inputSequence()
    seq('probe')
    seq('draft')
    if (key) seq('key', key)
    assert.throws(() => seq('submit', 'verified'))
  }
})

for (const [text, hint] of [
  ['Visit | Accessibility | Getting Here | Hours', 'inspect-screen'],
  ['Screen Capture tutorial — Accessibility features', 'inspect-screen'],
  ['Task complete. Accessibility | Privacy policy', 'inspect-result'],
  ['Accessibility\nWorking on the page', 'working'],
  ['Accessibility\nNeeds your attention', 'needs-review'],
  ['Enable Accessibility for Skydive', 'check-permissions'],
  ['Allow Screen & System\nAudio Recording', 'check-permissions'],
  ['Screen Recording permission is required', 'check-permissions'],
  ['Accessibility access denied', 'check-permissions'],
  ['Skydive would like to control this computer', 'check-permissions'],
  ['Skydive wants to record your screen', 'check-permissions'],
  ['Grant screen capture access', 'check-permissions'],
]) {
  test('screen context: ' + JSON.stringify(text), () => {
    assert.equal(classify(text), hint)
  })
}

function isolated(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-views-'))
  t.after(() => fs.rmSync(home, { recursive: true, force: true }))
  const dir = path.join(home, '.local/state/namespace-skydive')
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  const run = (cmd) =>
    spawnSync(process.execPath, ['scripts/session.mjs', cmd], {
      env: { HOME: home, PATH: process.env.PATH },
      encoding: 'utf8',
      timeout: 10000,
    })
  return { dir, run, files: captures(dir) }
}

test('each viewer frame clears the previous crop and uses private permissions', async (t) => {
  const { dir, files } = isolated(t)
  const screen = files.start()
  const folder = path.dirname(screen)
  fs.writeFileSync(screen, 'old')
  fs.writeFileSync(path.join(folder, 'preview.png'), 'old')
  const next = await files.capture({
    screenshot: async () => Buffer.from('fresh'),
  })
  assert.equal(next, screen)
  assert.equal(fs.readFileSync(screen, 'utf8'), 'fresh')
  assert.deepEqual(fs.readdirSync(folder), ['screen.png'])
  assert.equal(fs.statSync(folder).mode & 0o777, 0o700)
  assert.equal(fs.statSync(screen).mode & 0o777, 0o600)
  assert.equal(path.dirname(folder), dir)
})

test('preview accepts only dimensions and never a destination path', (t) => {
  const { files } = isolated(t)
  fs.writeFileSync(files.start(), 'test')
  assert.throws(() => files.render('../bad'), /width/)
  assert.throws(() => files.render('500', '/tmp/bad'), /crop/)
  assert.throws(() => files.render('500', '200x200+0+0 -write out.png'), /crop/)
})

test('optional ImageMagick crop stays private and is replaced on capture', (t) => {
  if (spawnSync('convert', ['-version']).status !== 0)
    return t.skip('ImageMagick unavailable')
  const { files } = isolated(t)
  const screen = files.start()
  fs.writeFileSync(
    screen,
    execFileSync('convert', ['-size', '40x40', 'xc:white', 'png:-']),
  )
  const preview = files.render('10', '20x10+0+0')
  assert.equal(path.dirname(preview), path.dirname(screen))
  assert.equal(fs.statSync(preview).mode & 0o777, 0o600)
  const png = fs.readFileSync(preview)
  assert.equal(png.readUInt32BE(16), 10)
  assert.equal(png.readUInt32BE(20), 5)
  files.start()
  assert.equal(fs.existsSync(preview), false)
})

for (const cmd of ['handoff', 'clean', 'stop']) {
  test('remove managed images on ' + cmd + ' even without a bound Mac', (t) => {
    const { dir, run, files } = isolated(t)
    const screen = files.start()
    fs.writeFileSync(screen, 'sensitive')
    fs.writeFileSync(path.join(dir, 'screen.png'), 'old capture')
    fs.writeFileSync(path.join(path.dirname(screen), 'preview.png'), 'preview')
    fs.writeFileSync(path.join(dir, 'sent'), 'keep')
    fs.writeFileSync(path.join(dir, 'unrelated.png'), 'keep')
    const result = run(cmd)
    assert.equal(result.status, cmd === 'stop' ? 1 : 0, result.stderr)
    assert.equal(fs.existsSync(path.dirname(screen)), false)
    assert.equal(fs.existsSync(path.join(dir, 'screen.png')), false)
    for (const name of ['sent', 'unrelated.png'])
      assert.equal(fs.readFileSync(path.join(dir, name), 'utf8'), 'keep')
  })
}

test('a handoff while the viewer is capturing cannot leave a new frame behind', async (t) => {
  const { dir } = isolated(t)
  let active = true
  const files = captures(dir, () => active)
  await assert.rejects(
    files.capture({
      screenshot: async () => {
        active = false
        return Buffer.from('private')
      },
    }),
    /suspended/,
  )
  assert.equal(fs.existsSync(path.join(dir, 'captures')), false)
  assert.throws(() => files.start(), /suspended/)
})
