import { running } from './state.mjs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const script = fs.readFileSync(new URL('install-mac.sh', import.meta.url))
const sha = createHash('sha256').update(script).digest('hex')
const encoded = gzipSync(script).toString('base64')
// Use the same signing requirement as the installer, including the OpenAI team.
const requirement = script.toString().match(/codesign --verify --deep --strict -R='([^']+)'/)
if (!requirement) throw Error('Missing signing requirement')
const cmd = {
  reopen: `test "$(sw_vers -productVersion | cut -d. -f1)" = 26 && cd ~/workspaces/SkydiveTest && codesign --verify --deep --strict -R='${requirement[1]}' ChatGPT.app && spctl -a -t execute ChatGPT.app && open ChatGPT.app`,
  install:
    'f=$(mktemp) && echo ' +
    encoded +
    ' | base64 -D | gzip -d > "$f" && echo "' +
    sha +
    '  $f" | shasum -a 256 -c - && bash "$f"',
  accessibility:
    'open "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"',
  recording:
    'open "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"',
}[process.argv[2]]
if (!cmd || process.argv[3] !== 'terminal-focused')
  throw Error('Confirm Terminal is focused')
import { view } from './viewer.mjs'
try {
  await view(await running(), async (page) => {
    await page.keyboard.type('                    ', { delay: 100 })
    await page.keyboard.type(cmd, { delay: 12 })
    await page.keyboard.press('Enter', { delay: 100 })
  })
} catch {
  console.error('Check login, session and Terminal before retrying.')
  process.exitCode = 1
}
