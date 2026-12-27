// Keep the Namespace desktop credential inside this process and the VNC session.
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { running, dir } from './state.mjs'
import { view } from './viewer.mjs'

async function main() {
  if (!stdin.isTTY || !stdout.isTTY) throw Error()
  const id = await running()
  await view(id, async (page, password) => {
    const path = dir + '/screen.png'
    await page.screenshot({ path })
    console.log(path)
    const prompt = createInterface({ input: stdin, output: stdout })
    try {
      const answer = await prompt.question(
        'Only for the native Privacy & Security dialog for Skydive with the Namespace account and an empty focused password field. Type CONFIRM or press Enter to cancel. ',
        { signal: AbortSignal.timeout(45000) },
      )
      if (answer !== 'CONFIRM' || (await running()) !== id) return
      if (!(await page.evaluate(() => window.ready))) return
      await page.keyboard.type(password, { delay: 90 })
      await page.keyboard.press('Enter', { delay: 100 })
    } finally {
      prompt.close()
    }
  })
}
main().catch(() => {
  console.error('Permission helper stopped. Check the dialog before proceeding.')
  process.exitCode = 1
})
