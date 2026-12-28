import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { setTimeout as delay } from 'node:timers/promises'
import { existsSync } from 'node:fs'
import { cliEnvironment } from './credentials.mjs'
import { dir } from './state.mjs'

export const browserPath =
  process.env.CHROMIUM ||
  (existsSync('/usr/bin/chromium')
    ? '/usr/bin/chromium'
    : chromium.executablePath())

export async function view(id, act) {
  const child = spawn('devbox', ['desktop', 'connect', id, '--no_open'], {
    env: cliEnvironment(),
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let browser, sock, timer
  const clean = () => {
    child.kill()
    sock?.destroy()
  }
  process.once('exit', clean)
  try {
    const [port, username, password] = await new Promise((resolve, reject) => {
      let log = ''
      timer = setTimeout(() => reject(Error('timeout')), 45000)
      function parse(chunk) {
        log += chunk
        const match = log.match(
          /127\.0\.0\.1:(\d+)[\s\S]*?Username:\s+(\S+)\s+Password:\s+(\S+)\s/,
        )
        if (match) {
          clearTimeout(timer)
          resolve(match.slice(1))
          log = ''
        }
      }
      child.stdout.on('data', parse)
      child.stderr.on('data', parse)
      child.once('exit', () => reject(Error('tunnel ended')))
    })
    browser = await chromium.launch({
      executablePath: browserPath,
    })
    const page = await browser.newPage({
      viewport: { width: 2560, height: 1600 },
    })
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== 'https://desktop.invalid') return route.abort()
      if (url.pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<body style="margin:0"></body>',
        })
      if (!/^\/(core|vendor)\/[\w./-]+\.js$/.test(url.pathname))
        return route.abort()
      const body = await readFile(
        new URL('../node_modules/@novnc/novnc' + url.pathname, import.meta.url),
      )
      await route.fulfill({ contentType: 'text/javascript', body })
    })
    await page.routeWebSocket('wss://desktop.invalid/vnc', (ws) => {
      sock = createConnection(Number(port), '127.0.0.1')
      ws.onMessage((data) => sock.write(data))
      sock.on('data', (data) => ws.send(data))
      sock.on('error', () => sock.destroy())
      sock.on('close', () => ws.close().catch(() => {}))
    })
    await page.goto('https://desktop.invalid/')
    await page.evaluate(
      async (credentials) => {
        const R = (await import('/core/rfb.js')).default
        const socket = new WebSocket('wss://desktop.invalid/vnc')
        const channel = {
          send: (data) => socket.send(data),
          close: () => socket.close(),
        }
        for (const key of [
          'binaryType',
          'onerror',
          'onmessage',
          'onopen',
          'onclose',
          'protocol',
          'readyState',
        ])
          Object.defineProperty(channel, key, {
            enumerable: true,
            get: () => socket[key],
            set: (value) => (socket[key] = value),
          })
        const r = new R(document.body, channel, { credentials })
        r.addEventListener('connect', () => {
          r.focus()
          window.ready = true
        })
        r.addEventListener('disconnect', () => (window.ready = false))
      },
      { username, password },
    )
    await page.waitForFunction(() => window.ready, null, { timeout: 20000 })
    await delay(4500)
    await page.keyboard.press('Shift', { delay: 100 })
    await delay(4000)
    await act(page, password)
    await delay(1800)
    if (!(await page.evaluate(() => window.ready))) throw Error('disconnected')
    await page.screenshot({ path: dir + '/screen.png' })
    console.log(dir + '/screen.png')
  } finally {
    clearTimeout(timer)
    clean()
    await browser?.close()
  }
}
