import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

// Only these files are owned by the skill. Never sweep a shared temp directory.
export function captures(dir, active = () => true) {
  const folder = path.join(dir, 'captures')
  const screen = path.join(folder, 'screen.png')
  const preview = path.join(folder, 'preview.png')
  function remove() {
    fs.rmSync(folder, { recursive: true, force: true })
    fs.rmSync(path.join(dir, 'screen.png'), { force: true }) // previous versions
  }
  function check() {
    if (!active()) {
      remove()
      throw Error('Screen access suspended')
    }
  }
  function start() {
    check()
    remove()
    fs.mkdirSync(folder, { mode: 0o700 })
    return screen
  }
  async function capture(page) {
    start()
    const data = await page.screenshot({ type: 'png' })
    check()
    fs.writeFileSync(screen, data, { flag: 'wx', mode: 0o600 })
    return screen
  }
  function render(width = '1200', crop) {
    check()
    if (!fs.lstatSync(folder).isDirectory() || !fs.lstatSync(screen).isFile())
      throw Error('No managed capture')
    fs.rmSync(preview, { force: true })
    if (!/^[1-9]\d{0,3}$/.test(width) || +width > 4096)
      throw Error('Invalid width')
    const args = ['-limit', 'disk', '0', 'png:-']
    if (crop !== undefined) {
      if (!/^[1-9]\d{0,3}x[1-9]\d{0,3}\+\d{1,4}\+\d{1,4}$/.test(crop))
        throw Error('Invalid crop')
      args.push('-crop', crop, '+repage')
    }
    args.push('-resize', width + 'x>', '-strip', 'png:-')
    const image = execFileSync('convert', args, {
      input: fs.readFileSync(screen),
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 10000,
      maxBuffer: 32 * 1024 * 1024,
    })
    check()
    fs.writeFileSync(preview, image, { flag: 'wx', mode: 0o600 })
    return preview
  }
  return { start, capture, render, remove }
}
