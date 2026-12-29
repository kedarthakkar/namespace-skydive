import { createClient, createRegionTransport } from '@namespacelabs/sdk'
import {
  DevBoxService,
  AccessMode,
  PersistenceMode,
} from '@namespacelabs/sdk/proto/namespace/private/devbox/devbox_pb'
import { captures } from './captures.mjs'
import { cliEnvironment, tokenSource } from './credentials.mjs'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

process.umask(0o077)
// Find the per-user CLI even in fresh non-login shells.
process.env.PATH += path.delimiter + path.join(os.homedir(), '.local/bin')
export const dir = path.join(os.homedir(), '.local/state/namespace-skydive')
fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
export function read(key) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, key), 'utf8'))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
}
export const frames = captures(dir, () => {
  const budget = read('budget')
  return !read('handoff') && budget && !budget.end && Date.now() < budget.until
})

export function save(key, value) {
  const dest = path.join(dir, key),
    tmp = dest + '.' + process.pid
  fs.writeFileSync(tmp, JSON.stringify(value), { flush: true })
  fs.renameSync(tmp, dest)
}
export function cli(...args) {
  return execFileSync('devbox', args, {
    env: cliEnvironment(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 45000,
  })
}
export const api = createClient(
  DevBoxService,
  createRegionTransport('iad', {
    tokenSource,
    baseUrl: 'https://private-api.iad.namespaceapis.com',
  }),
)
export function spec(site = 'ord') {
  if (!['ord', 'iad'].includes(site)) throw Error('site')
  return {
    site,
    name: 'namespace-skydive',
    accessMode: AccessMode.USER_PRIVATE,
    instanceShape: {
      virtualCpu: 6,
      memoryMegabytes: 14336,
      machineArch: 'arm64',
      os: 'macos',
      selectors: [
        { name: 'macos.version', value: '26.x' },
        { name: 'macos.purpose', value: 'githubrunner' },
      ],
    },
    persistenceMode: PersistenceMode.WHOLE_SYSTEM,
    volumeSizeGb: 650n,
    versionControl: {},
    busyEnsureMinimumDuration: { seconds: 300n },
    activate: false,
  }
}
export function validate(d, id) {
  const s = spec(d.site)
  if (
    !id ||
    id !== d.id ||
    d.name !== s.name ||
    d.accessMode !== s.accessMode ||
    d.ephemeral ||
    d.spec?.wholeSystemPersistency !== true ||
    d.volumeSizeGb !== s.volumeSizeGb ||
    (d.resolvedImage?.name && d.resolvedImage.name !== 'tahoe') ||
    d.busyEnsureMinimumDuration?.seconds !== 300n ||
    Object.entries(s.instanceShape).some(([k, v]) =>
      k === 'selectors'
        ? v.some(
            (sel) =>
              !d.instanceShape?.selectors.some(
                (x) => x.name === sel.name && x.value === sel.value,
              ),
          )
        : v !== d.instanceShape?.[k],
    )
  )
    throw Error('target mismatch')
}
export async function status() {
  const id = read('id')
  if (!id) throw Error('no binding')
  const { devbox, instanceId } = await api.fetch(
    { idOrName: id, returnActivatedInstance: true },
    { timeoutMs: 12000 },
  )
  validate(devbox, id)
  return { id, instanceId }
}
export async function running() {
  if (read('handoff')) throw Error('Private login in progress')
  const { id, instanceId } = await status(),
    run = read('budget')
  if (
    !instanceId ||
    !run?.pid ||
    run.end ||
    run.id !== id ||
    Date.now() >= run.until ||
    run.instance !== instanceId
  )
    throw Error('inactive')
  process.kill(run.pid, 0)
  return id
}

// Only allow automatic adoption of an unambiguous private target.
export function existingTarget(devboxes, cursor) {
  if (cursor.length || devboxes.length !== 1)
    throw Error('expected one private Devbox')
  const [box] = devboxes
  validate(box, box.id)
  return box.id
}
