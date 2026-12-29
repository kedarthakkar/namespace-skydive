import { frames } from './state.mjs'

try {
  if (process.argv.length > 4) throw Error('Unexpected argument')
  console.log(frames.render(...process.argv.slice(2)))
} catch {
  console.error(
    'Preview unavailable. Check the session, ImageMagick and arguments: preview.mjs [width [WxH+X+Y]]',
  )
  process.exitCode = 1
}
