import { tokenSource, watchdogEnvironment, unattended } from './credentials.mjs'
import { minutes, runBudget } from './policy.mjs'
import { api, read, save, status, running, cli, dir, frames } from './state.mjs'
import { createDevboxClient } from '@namespacelabs/sdk/devbox'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
const minute = 60000
async function stop() {
  try {
    await shutdown()
  } finally {
    frames.remove()
  }
}
async function shutdown() {
  const { id, instanceId } = await status()
  if (instanceId) cli('shutdown', id, '--force')
  for (let n = 0; n < 20; n++) {
    if (!(await status()).instanceId) {
      const b = read('budget')
      if (b && !b.end)
        save('budget', {
          ...b,
          end: Date.now(),
          spent: b.spent + Math.ceil((Date.now() - b.start) / minute) * b.rate,
        })
      console.log(
        'Stopped',
        read('budget')?.spent,
        'estimated cumulative cents',
      )
      return
    }
    await delay(3000)
  }
  throw Error('shutdown')
}
async function main([cmd, cap, rate, reserve]) {
  if (cmd === 'clean') {
    frames.remove()
    return console.log('Cleared local screenshots')
  }
  if (cmd === 'stop') return stop()
  if (cmd === 'handoff') {
    save('handoff', true)
    frames.remove()
    return console.log('Desktop access suspended')
  }
  if (cmd === 'resume' && cap === 'user-confirmed') {
    save('handoff', false)
    return console.log('Desktop access restored')
  }
  if (cmd === 'cost') {
    const b = read('budget')
    if (!b) return console.log('No local budget history')
    const elapsed = b.end ? 0 : Math.ceil((Date.now() - b.start) / minute)
    console.log(
      'Estimated cumulative compute cents',
      b.spent + elapsed * b.rate,
    )
    if (!b.end) console.log('Stop by', new Date(b.until).toISOString())
    return
  }
  if (cmd === 'watch') {
    while (true) {
      const b = read('budget')
      if (b?.start !== Number(cap) || b.end) return
      if (Date.now() >= b.until) {
        try {
          await stop()
          return
        } catch {}
      }
      await delay(3000)
    }
  }
  if (cmd === 'run' || cmd === 'start' || cmd === 'adopt') {
    if (read('handoff')) throw Error('private sign-in pending')
    if (cmd === 'run' && (read('task') || fs.existsSync(dir + '/sent')))
      throw Error('check previous task')
    if (unattended() && cmd !== 'run')
      throw Error('use run for unattended tasks')
    const lock = dir + '/starting'
    fs.mkdirSync(lock)
    try {
      const { id, instanceId } = await status(),
        old = read('budget')
      if (instanceId && cmd === 'run') throw Error('Mac already active')
      if (instanceId && cmd === 'start') {
        await running()
        console.log('Reconnected')
        return
      }
      if (old && !old.end) throw Error('unresolved session')
      if (cmd === 'adopt' && !instanceId) throw Error('not running')
      const spent = old?.spent ?? 0
      if (cmd === 'run') {
        const settings = runBudget(process.env, spent, cap)
        cap = settings.cap
        rate = settings.rate
        reserve = 3
      }
      const mins = minutes(cap, rate, spent, reserve)
      frames.remove()
      const start = Date.now(),
        until = start + mins * minute
      save('budget', { id, spent, rate: +rate, start, until })
      const child = spawn(
        process.execPath,
        [process.argv[1], 'watch', String(start)],
        { detached: true, stdio: 'ignore', env: watchdogEnvironment() },
      )
      child.unref()
      save('budget', { id, spent, rate: +rate, start, until, pid: child.pid })
      await delay(800)
      process.kill(child.pid, 0)
      try {
        if (!instanceId)
          await api.activate(
            { idOrName: id, waitForReadiness: true },
            { timeoutMs: Math.min(180000, mins * minute) },
          )
        const instance = (await status()).instanceId
        save('budget', { ...read('budget'), instance })
        await running()
        console.log('Active until', new Date(until).toISOString())
      } catch (e) {
        await stop()
        throw e
      }
    } finally {
      fs.rmdirSync(lock)
    }
    return
  }
  if (cmd === 'install' || cmd === 'os') {
    const id = await running(),
      c = createDevboxClient({ tokenSource })
    try {
      const box = await c.devboxes.get(id)
      if (box.id !== id || box.info.state !== 'running') throw Error()
      const os = await box.exec(['/usr/bin/sw_vers', '-productVersion'])
      console.log('macOS', os.stdout.trim())
      if (!/^26\./.test(os.stdout)) throw Error('OS')
      if (cmd === 'os') return
      const script = fs.readFileSync(
        new URL('install-mac.sh', import.meta.url),
        'utf8',
      )
      const result = await box.exec(['/bin/bash', '-c', script], {
        timeoutMs: 360000,
      })
      if (result.exitCode !== 0 || !result.stdout.trim().endsWith('verified')) {
        throw Error('install')
      }
      console.log('Signature and Gatekeeper passed, launched')
    } finally {
      c.close()
    }
    return
  }
  throw Error('command')
}
main(process.argv.slice(2)).catch((e) => {
  console.error(
    'Session failed',
    e.code ?? '',
    [
      'budget',
      'use run for unattended tasks',
      'check previous task',
      'private sign-in pending',
      'Mac already active',
      'unresolved session',
      'inactive',
      'target mismatch',
      'install',
      'OS',
      'shutdown',
    ].includes(e.message)
      ? e.message
      : 'Check authentication and Devbox state',
  )
  process.exitCode = 1
})
