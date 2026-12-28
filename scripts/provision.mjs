import {
  api,
  cli,
  spec,
  validate,
  read,
  save,
  status,
  existingTarget,
} from './state.mjs'
import { unattended } from './credentials.mjs'
try {
  if (unattended() && ['bind', 'create'].includes(process.argv[2]))
    throw Error('unattended mode requires an existing private Mac')
  if (read('handoff'))
    console.log('Private sign-in pending. Wait for user confirmation.')
  cli('auth', 'check-login')
  const { devboxes, paginationCursor } = await api.list(
    {},
    { timeoutMs: 12000 },
  )
  if (!read('id') && process.argv[2] === 'existing') {
    const id = existingTarget(devboxes, paginationCursor)
    const { devbox, instanceId } = await api.fetch(
      { idOrName: id, returnActivatedInstance: true },
      { timeoutMs: 12000 },
    )
    validate(devbox, id)
    if (instanceId) throw Error('already active, check for another operator')
    save('id', id)
    console.log('Bound existing private Mac')
  }
  if (read('id')) {
    const { instanceId } = await status()
    const session = read('budget')
    if (!instanceId) console.log('stopped')
    else if (!session?.end && session?.instance === instanceId)
      console.log('running')
    else console.log('Instance allocated. Readiness unconfirmed.')
  } else if (process.argv[2] === 'bind') {
    const id = process.argv[3]
    const match = devboxes.find((d) => d.id === id)
    if (!match) throw Error('target mismatch')
    validate(match, id)
    save('id', id)
    console.log('Bound existing private Mac')
  } else if (devboxes.length || paginationCursor.length) {
    console.error(
      'Existing Devbox found. Check ownership and bind only an authorized matching target.',
    )
    process.exitCode = 1
  } else if (process.argv[2] === 'create') {
    const { devbox } = await api.create(spec(process.argv[3]), {
      timeoutMs: 45000,
    })
    if (!devbox?.id) throw Error()
    validate(devbox, devbox.id)
    save('id', devbox.id)
    console.log('Created and bound private Mac')
  } else console.log('No existing Devbox')
} catch (e) {
  const size = e.rawMessage?.match(
    /^volume size (\d+) GB exceeds maximum allowed size of (\d+) GB/,
  )
  if (size) {
    console.error(
      'Requested',
      size[1],
      'GiB. Namespace maximum is',
      size[2],
      'GiB. Request a limit increase before retrying.',
    )
  } else
    console.error(
      'Provision check failed',
      e.code ?? '',
      [
        'target mismatch',
        'expected one private Devbox',
        'Invalid Namespace runtime credential',
        'tmpfs required',
        'unattended mode requires an existing private Mac',
        'already active, check for another operator',
      ].includes(e.message)
        ? e.message
        : 'Check Namespace login and network access',
    )
  process.exitCode = 1
}
