import test from 'node:test'
import assert from 'node:assert/strict'
import { spec, validate } from '../scripts/state.mjs'
const fixture = () => ({
  ...spec(),
  id: 'sample',
  spec: { wholeSystemPersistency: false },
})
test('private workspace only', () => {
  const s = spec()
  assert.equal(s.persistenceMode, 1)
  assert.equal(s.accessMode, 1)
  assert.equal(s.activate, false)
  assert.equal(s.instanceShape.selectors[0].value, '26.x')
  validate(fixture(), 'sample')
})
test('alternate region', () => assert.equal(spec('iad').site, 'iad'))
for (const [key, value] of Object.entries({
  id: 'other',
  name: 'other',
  site: 'other',
  spec: { wholeSystemPersistency: true },
  ephemeral: {},
  accessMode: 2,
  volumeSizeGb: 151n,
  busyEnsureMinimumDuration: { seconds: 301n },
  resolvedImage: { name: 'sequoia' },
})) {
  test('refuse ' + key, () =>
    assert.throws(() => validate({ ...fixture(), [key]: value }, 'sample')),
  )
}
for (const field of Object.keys(spec().instanceShape)) {
  test('check ' + field, () => {
    const d = fixture()
    delete d.instanceShape[field]
    assert.throws(() => validate(d, 'sample'))
  })
}
import { minutes, draft } from '../scripts/policy.mjs'
test('reserve ten minutes and subtract prior costs', () =>
  assert.equal(minutes(330, 6, 24), 41))
for (const values of [
  [60, 6, 0],
  [360, 0, 0],
  [360, 6, -1],
  [360, 6, 301],
  [360, NaN, 0],
  [360, 6.1, 0],
]) {
  test('refuse budget ' + values, () => assert.throws(() => minutes(...values)))
}
for (const text of ['', '   ', 'a\nb', '\r', 'a'.repeat(1001), 'a\u001b']) {
  test('reject unsafe draft ' + JSON.stringify(text.slice(0, 10)), () =>
    assert.equal(draft(text), false),
  )
}
test('single-line draft', () =>
  assert.ok(draft('Use Safari to check the live NBA scoreboard.')))
import { classify } from '../scripts/policy.mjs'
for (const [label, text] of Object.entries({
  login: 'Sign in to ChatGPT',
  'check-permissions': 'Allow Screen & System Audio Recording',
  'needs-review': 'Take over',
  working: 'Working on the task',
  'inspect-result': 'No games are currently live',
  'inspect-screen': '',
}))
  test('screen hint ' + label, () => assert.equal(classify(text), label))
