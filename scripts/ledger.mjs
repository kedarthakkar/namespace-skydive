import fs from 'node:fs'
import { draft } from './policy.mjs'

// Write and flush intent before touching the remote input. A lost ACK must
// leave a durable barrier, even if the next operator is a fresh Codex chat.
export function begin(dir, id, instance, text) {
  if (!draft(text) || !id || !instance || fs.existsSync(dir + '/sent'))
    throw Error('Invalid or pending task')
  fs.writeFileSync(
    dir + '/task',
    JSON.stringify({ id, instance, phase: 'draft', at: Date.now() }),
    { flag: 'wx', flush: true, mode: 0o600 },
  )
}
export function reserve(dir, id, instance) {
  const task = JSON.parse(fs.readFileSync(dir + '/task', 'utf8'))
  if (
    !instance ||
    task.instance !== instance ||
    task.id !== id ||
    task.phase !== 'draft'
  )
    throw Error('Mismatched draft')
  fs.writeFileSync(dir + '/sent', String(Date.now()), {
    flag: 'wx',
    flush: true,
    mode: 0o600,
  })
  return { ...task, phase: 'uncertain', sent: Date.now() }
}
