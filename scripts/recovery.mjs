import { read, save, dir, running } from './state.mjs'
import fs from 'node:fs'
const task = read('task'),
  sent = fs.existsSync(dir + '/sent')
const cmd = process.argv[2]
if (
  cmd === 'discard' &&
  task?.phase === 'draft' &&
  !sent &&
  task.id === (await running()) &&
  task.instance === read('budget').instance &&
  process.argv[3] === 'empty-unsent'
) {
  fs.renameSync(dir + '/task', dir + '/discarded-' + task.at)
  console.log('Unsent draft discarded')
} else if (
  cmd === 'complete' &&
  task &&
  task.instance === read('budget')?.instance &&
  sent &&
  task.id === (await running()) &&
  process.argv[3] === 'visually-verified'
) {
  save('task', { ...task, phase: 'verified', verified: Date.now() })
  console.log('Verification recorded')
} else if (cmd === 'archive' && task?.phase === 'verified') {
  fs.renameSync(dir + '/sent', dir + '/sent-' + task.at)
  fs.renameSync(dir + '/task', dir + '/task-' + task.at)
  console.log('Ready for next request')
} else {
  console.log(
    task?.phase === 'verified'
      ? 'Already verified'
      : sent
        ? 'Observe only, possible submission'
        : task
          ? 'Inspect existing draft'
          : 'No pending task',
  )
}
