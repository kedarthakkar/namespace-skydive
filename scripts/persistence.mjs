import { isColdRestart } from './policy.mjs'
import { read, save, running, status } from './state.mjs'

const command = process.argv[2]
try {
  const { id, instanceId } = await status()
  const previous = read('persistence')
  if (command === 'baseline' && process.argv[3] === 'signed-in-and-ready') {
    await running()
    save('persistence', { id, first: instanceId, at: Date.now() })
    console.log(
      'Baseline recorded. Stop the Mac, then record the stopped state.',
    )
  } else if (
    command === 'stopped' &&
    previous?.id === id &&
    !instanceId &&
    read('budget')?.end
  ) {
    save('persistence', { ...previous, stopped: Date.now() })
    console.log('Confirmed shutdown. Start a new session on this same Mac.')
  } else if (
    command === 'check' &&
    isColdRestart(previous, { id, instanceId }, read('budget'))
  ) {
    await running()
    console.log(
      'Different boot on the same whole-system Devbox. Verify retained app, login and permissions visually before setup.',
    )
  } else throw Error()
} catch {
  console.error(
    'Persistence transition unverified. Check the bound Mac, boot and test sequence.',
  )
  process.exitCode = 1
}
