import { draft } from './policy.mjs'
import { running, dir, frames, read, save } from './state.mjs'
import { view } from './viewer.mjs'
import { begin, reserve } from './ledger.mjs'
import { inputSequence, probe } from './input.mjs'
import { createInterface } from 'node:readline'
async function main() {
  const id = await running()
  await view(id, async (page) => {
    const sequence = inputSequence()
    let probing = false
    async function action(cmd, ...args) {
      sequence(cmd, args[0])
      const press = (key) => page.keyboard.press(key, { delay: 120 })
      const type = (text) => page.keyboard.type(text, { delay: 40 })
      const task = read('task')
      if (cmd === 'snap') return
      if (
        cmd === 'click' &&
        args.length === 2 &&
        args.every((v) => /^\d+$/.test(v))
      )
        return page.mouse.click(...args.map(Number), { delay: 120 })
      if (
        cmd === 'drag' &&
        args.length === 4 &&
        args.every((v) => /^\d+$/.test(v))
      ) {
        const [x, y, X, Y] = args.map(Number)
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.waitForTimeout(300)
        await page.mouse.move(X, Y, { steps: 24 })
        await page.mouse.up()
        return
      }
      if (cmd === 'open') return press('Control+Space')
      if (
        cmd === 'key' &&
        [
          'Escape',
          'Tab',
          'Meta+q',
          'Meta+Space',
          'Meta+Shift+g',
          'Meta+a',
          'Backspace',
          'ArrowDown',
          'ArrowRight',
          'ArrowUp',
        ].includes(args[0])
      )
        return press(args[0])
      if (cmd === 'path')
        return type('~/workspaces/namespace-skydive/ChatGPT.app')
      if (cmd === 'legacy-path')
        return type('~/workspaces/SkydiveTest/ChatGPT.app')
      if (cmd === 'enter' && !task && !probing) return press('Enter')
      if (cmd === 'probe' && !task && process.argv[2] === 'interactive') {
        probing = true
        return probe(page)
      }
      if (cmd === 'draft' && args.length === 1 && draft(args[0])) {
        begin(dir, id, read('budget').instance, args[0])
        return type(args[0])
      }
      if (
        cmd === 'submit' &&
        task?.id === id &&
        task.phase === 'draft' &&
        args[0] === 'verified'
      ) {
        save('task', reserve(dir, id, read('budget').instance))
        return press('Enter')
      }
      throw Error()
    }
    if (process.argv[2] !== 'interactive')
      return action(...process.argv.slice(2))
    async function capture() {
      await page.waitForTimeout(2000)
      if (!(await page.evaluate(() => window.ready))) throw Error()
      console.log(await frames.capture(page))
    }
    await capture()
    const lines = createInterface({ input: process.stdin })
    try {
      for await (const line of lines) {
        if (line === 'quit') break
        if ((await running()) !== id) throw Error()
        if (line.startsWith('draft ')) await action('draft', line.slice(6))
        else await action(...line.split(' '))
        if (line === 'submit verified') break
        await capture()
      }
    } finally {
      lines.close()
    }
  })
}
main().catch(() => {
  console.error(
    'Check auth, session, task state and command. Never resend after an uncertain submission.',
  )
  process.exitCode = 1
})
