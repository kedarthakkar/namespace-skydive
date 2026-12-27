import { api, cli, spec, validate, read, save, status } from './state.mjs'
try {
  if (read('handoff')) console.log('Private sign-in pending. Wait for user confirmation.')
  cli('auth', 'check-login')
  const { devboxes, paginationCursor } = await api.list(
    {},
    { timeoutMs: 12000 },
  )
  if (read('id')) {
    console.log((await status()).instanceId ? 'running' : 'stopped')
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
    save('id', devbox.id)
    validate(devbox, devbox.id)
    console.log('Created and bound private Mac')
  } else console.log('No existing Devbox')
} catch (e) {
  console.error(
    'Provision check failed',
    e.code ?? '',
    e.message === 'target mismatch' ? 'target mismatch' : '',
  )
  process.exitCode = 1
}
