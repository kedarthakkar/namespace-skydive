import test from 'node:test'
import assert from 'node:assert/strict'
import { spec, validate } from '../scripts/state.mjs'
const fixture = () => ({
  ...spec(),
  id: 'sample',
  spec: { wholeSystemPersistency: true },
})
test('private whole-system only', () => {
  const s = spec()
  assert.equal(s.persistenceMode, 2)
  assert.equal(s.volumeSizeGb, 650n)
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
  spec: { wholeSystemPersistency: false },
  ephemeral: {},
  accessMode: 2,
  volumeSizeGb: 649n,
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
  assert.ok(draft('Summarize the visible document.')))
import { classify } from '../scripts/policy.mjs'
for (const [label, text] of Object.entries({
  login: 'Sign in to ChatGPT',
  'check-permissions': 'Allow Screen & System Audio Recording',
  'needs-review': 'Take over',
  working: 'Working on the task',
  'inspect-result': 'Task completed',
  'inspect-screen': 'No matching items found',
}))
  test('screen hint ' + label, () => assert.equal(classify(text), label))
test('refuse a 600 GiB disk with the default Tahoe image', () => {
  assert.throws(() => validate({ ...fixture(), volumeSizeGb: 600n }, 'sample'))
})
test('refuse workspace persistence even on a large enough disk', () => {
  const target = fixture()
  target.spec.wholeSystemPersistency = false
  assert.throws(() => validate(target, 'sample'))
})
test('reject an absent persistence flag', () => {
  assert.throws(() => validate({ ...fixture(), spec: {} }, 'sample'))
})
import { isColdRestart } from '../scripts/policy.mjs'
const baseline = { id: 'unit', first: 'first', at: 1, stopped: 2 }
const current = { id: 'unit', instanceId: 'second' }
const session = { id: 'unit', instance: 'second', start: 3 }
test('recognize a new boot on the original persistent Mac', () =>
  assert.ok(isColdRestart(baseline, current, session)))
for (const [label, prior, now, run] of [
  [
    'same boot',
    baseline,
    { ...current, instanceId: 'first' },
    { ...session, instance: 'first' },
  ],
  [
    'replacement Mac',
    baseline,
    { ...current, id: 'another' },
    { ...session, id: 'another' },
  ],
  ['missing stop', { ...baseline, stopped: undefined }, current, session],
  ['stale timer', baseline, current, { ...session, start: 1 }],
  ['ended session', baseline, current, { ...session, end: 4 }],
]) {
  test('reject ' + label, () =>
    assert.equal(isColdRestart(prior, now, run), false),
  )
}

import { create, toJson } from '@bufbuild/protobuf'
import { DevBoxService } from '@namespacelabs/sdk/proto/namespace/private/devbox/devbox_pb'

for (const site of ['ord', 'iad']) {
  test('SDK encodes whole-system provisioning at ' + site, () => {
    const schema = DevBoxService.method.create.input
    const request = create(schema, spec(site))
    const wire = toJson(schema, request)
    assert.equal(wire.site, site)
    assert.equal(wire.accessMode, 'USER_PRIVATE')
    assert.equal(wire.persistenceMode, 'PERSISTENCE_MODE_WHOLE_SYSTEM')
    assert.equal(wire.volumeSizeGb, '650')
    assert.equal(wire.busyEnsureMinimumDuration, '300s')
    assert.equal(request.activate, false)
    assert.deepEqual(wire.versionControl, {})
  })
}
test('explicit stop margin for a short session', () => {
  assert.equal(minutes(348, 6, 288, 3), 7)
  for (const reserve of [2, -1, Infinity, 'invalid', 0.5]) {
    assert.throws(() => minutes(348, 6, 288, reserve))
  }
})

import { existingTarget } from '../scripts/state.mjs'
test('discover exactly one matching private Mac without a saved ID', () => {
  assert.equal(existingTarget([fixture()], new Uint8Array()), 'sample')
})
for (const [reason, boxes, cursor] of [
  ['empty inventory', [], []],
  ['ambiguous inventory', [fixture(), fixture()], []],
  ['more pages', [fixture()], [1]],
  ['public target', [{ ...fixture(), accessMode: 2 }], []],
  ['other machine', [{ ...fixture(), name: 'other' }], []],
  ['missing identity', [{ ...fixture(), id: '' }], []],
]) {
  test('refuse discovery with ' + reason, () =>
    assert.throws(() => existingTarget(boxes, new Uint8Array(cursor))))
}
