// Return the browser challenge before the CLI's blocking request finishes.
// Only lifecycle metadata goes to disk. The CLI manages its own credentials.
import { fork, spawn } from 'node:child_process'
import { once } from 'node:events'
import fs from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { unattended } from './credentials.mjs'
import { dir, read, save } from './state.mjs'

const key = 'namespace-login'
const limit = 240000
const action = process.argv[2]

function pending(state) {
  if (
    !state ||
    state.result !== 'waiting' ||
    Date.now() - state.at > limit + 5000
  )
    return false
  try {
    process.kill(state.pid, 0)
    return true
  } catch {
    return false
  }
}

function challenge(output) {
  const link = output.match(
    /^\s*(https:\/\/cloud\.namespace\.so\/\S+)[ \t]*\r?$/m,
  )?.[1]
  const code = output.match(
    /^Verification code: +([A-Za-z0-9]+-[A-Za-z0-9]+)[ \t]*\r?\n/m,
  )?.[1]
  if (!link || !code) return
  if (!URL.canParse(link)) return
  const url = new URL(link)
  if (
    url.origin !== 'https://cloud.namespace.so' ||
    url.searchParams.get('code') !== code
  )
    return
  return { link, code }
}

async function worker() {
  const state = { pid: process.pid, at: Date.now(), result: 'waiting' }
  try {
    fs.writeFileSync(dir + '/' + key, JSON.stringify(state), {
      flag: 'wx',
      mode: 0o600,
    })
  } catch {
    process.send({ result: 'busy' })
    return
  }
  let result = 'failed'
  let sent = false
  try {
    const child = spawn('devbox', ['login', '--browser=false'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: limit,
    })
    // Unexpected CLI output must not block the caller for the whole approval window.
    const linkDeadline = setTimeout(() => {
      if (!sent) child.kill()
    }, 30000)
    child.once('close', () => clearTimeout(linkDeadline))
    let output = ''
    function consume(chunk) {
      output = (output + chunk).slice(-16384)
      if (sent) return
      const prompt = challenge(output)
      if (prompt) {
        sent = true
        process.send(prompt)
        output = output.slice(
          output.indexOf('\n', output.indexOf('Verification code:')) + 1,
        )
      }
    }
    child.stdout.on('data', consume)
    child.stderr.on('data', consume)
    const [status, signal] = await once(child, 'close')
    if (status === 0) result = 'finished'
    else if (/\b524\b/.test(output)) result = '524'
    else if (!sent) result = 'missing-challenge'
    else if (signal === 'SIGTERM') result = 'timeout'
  } finally {
    save(key, { ...state, result })
    if (!sent && process.connected) process.send({ result })
  }
}

function report(result) {
  if (result === 'finished') return // setup.sh must still verify the account
  if (result === '524')
    console.error(
      'Namespace login timed out (HTTP 524). The old link is no longer usable.',
    )
  else if (result === 'missing-challenge')
    console.error(
      'Namespace CLI did not provide a valid verification link and matching code. Check the CLI version and network.',
    )
  else if (result === 'busy')
    console.error('Namespace login already started. Use --wait to resume it.')
  else
    console.error(
      'Namespace login failed or expired. Check connectivity and sign in again when ready.',
    )
  process.exitCode = 1
}

async function main() {
  const previous = read(key)
  if (action === '--wait') {
    if (!previous) return report('missing')
    let state = previous
    while (pending(state)) {
      await delay(500)
      state = read(key)
      if (state?.at !== previous.at || state?.pid !== previous.pid)
        return report('busy')
    }
    return report(state.result)
  }
  if (action !== '--start') throw Error()
  if (pending(previous)) return report('busy')
  if (previous) fs.unlinkSync(dir + '/' + key)
  const child = fork(new URL(import.meta.url), ['worker'], {
    detached: true,
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  })
  const prompt = await new Promise((resolve, reject) => {
    child.once('message', resolve)
    child.once('error', reject)
    child.once('exit', () => resolve({ result: 'failed' }))
  })
  child.unref()
  if (child.connected) child.disconnect()
  if (prompt.result) return report(prompt.result)
  console.log(
    'NAMESPACE_LOGIN_PENDING (exit 42). Share this private link and code with the user NOW, before waiting.',
  )
  console.log(prompt.link)
  console.log('Verification code:', prompt.code)
  console.log(
    'Approve only if the code matches. The CLI is waiting in the background.',
  )
  process.exitCode = 42
}

try {
  if (unattended()) {
    console.error('Interactive login disabled in unattended mode.')
    process.exitCode = 1
  } else if (action === 'worker' && process.send) await worker()
  else await main()
} catch {
  console.error(
    'Namespace login helper failed. Check the CLI and private state directory.',
  )
  process.exitCode = 1
}
