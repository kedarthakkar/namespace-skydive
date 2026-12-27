import { cli, running, dir } from './state.mjs'
import { classify } from './policy.mjs'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const file = dir + '/screen.png'
try {
  const id = await running()
  fs.rmSync(file, { force: true })
  cli('desktop', 'screenshot', id, '--file', file)
  console.log(new Date().toISOString(), file)
  try {
    const text = execFileSync('tesseract', [file, 'stdout'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      encoding: 'utf8',
      timeout: 15000,
    })
    console.log(classify(text))
  } catch {
    console.log('Inspect screen manually')
  }
} catch {
  console.error('Capture failed. Check session state before reconnecting.')
  process.exitCode = 1
}
