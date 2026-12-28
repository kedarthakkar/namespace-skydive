// A direct, personal runtime variable is optional. Never mutate the operator's
// login, put the JSON on a command line, or pass it to the desktop browser.
import fs from 'node:fs'
import path from 'node:path'
import { loadDefaults } from '@namespacelabs/sdk'

const key = 'NAMESPACE_SKYDIVE_TOKEN_JSON'
const supplied = process.env[key]
delete process.env[key]
export const hasRuntimeToken = supplied !== undefined
let home
let file

export function unattended() {
  return hasRuntimeToken || process.env.NAMESPACE_SKYDIVE_UNATTENDED === '1'
}

function tokenFile() {
  if (file) return file
  let token
  try {
    token = JSON.parse(supplied)
    if (
      ![token.session_token, token.bearer_token].some(
        (value) => typeof value === 'string' && value.trim().length > 0,
      )
    )
      throw Error()
  } catch {
    throw Error('Invalid Namespace runtime credential')
  }

  // The Devbox CLI reads HOME, while the SDK supports NSC_TOKEN_FILE.
  // Both see the same private tmpfs file and a fresh per-process token cache.
  const root = '/dev/shm'
  if (fs.statfsSync(root).type !== 0x01021994) throw Error('tmpfs required')
  home = fs.mkdtempSync(path.join(root, 'namespace-skydive-'))
  const cleanup = () => fs.rmSync(home, { recursive: true, force: true })
  process.once('exit', cleanup)
  for (const [signal, code] of [
    ['SIGINT', 130],
    ['SIGTERM', 143],
    ['SIGHUP', 129],
  ]) {
    process.once(signal, () => process.exit(code))
  }
  const folder = path.join(home, '.config', 'ns')
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 })
  const target = path.join(folder, 'token.json')
  fs.writeFileSync(target, JSON.stringify(token), { flag: 'wx', mode: 0o600 })
  file = target
  return file
}

export function cliEnvironment() {
  if (!hasRuntimeToken) return process.env
  const token = tokenFile()
  return {
    ...process.env,
    HOME: home,
    XDG_CONFIG_HOME: path.join(home, '.config'),
    NSC_TOKEN_FILE: token,
  }
}

export function tokenSource() {
  if (!hasRuntimeToken) return loadDefaults()
  // loadDefaults reads the path synchronously, before its first await.
  const previous = process.env.NSC_TOKEN_FILE
  process.env.NSC_TOKEN_FILE = tokenFile()
  try {
    return loadDefaults()
  } finally {
    if (previous === undefined) delete process.env.NSC_TOKEN_FILE
    else process.env.NSC_TOKEN_FILE = previous
  }
}

// The detached shutdown process needs its own credential lifetime.
export function watchdogEnvironment() {
  return hasRuntimeToken ? { ...process.env, [key]: supplied } : process.env
}
