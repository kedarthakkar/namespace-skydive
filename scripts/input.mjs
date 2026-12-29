// A visible selection proves where keystrokes landed. Only the operator can
// confirm the screenshot. Keep that confirmation tied to this viewer.
export function inputSequence() {
  let phase = 'idle'
  return (cmd, arg) => {
    if (cmd === 'snap') return
    const previous = phase
    phase = 'idle'
    if (cmd === 'probe') {
      phase = 'probe'
    } else if (cmd === 'draft') {
      if (previous !== 'probe')
        throw Error('Check the selected focus marker first')
      phase = 'draft'
    } else if (cmd === 'key' && arg === 'Meta+a' && previous === 'draft') {
      phase = 'selected'
    } else if (
      cmd === 'key' &&
      arg === 'ArrowRight' &&
      previous === 'selected'
    ) {
      phase = 'review'
    } else if (cmd === 'submit') {
      if (previous !== 'review' || arg !== 'verified')
        throw Error('Review the selection and caret in this viewer first')
    }
  }
}

export async function probe(page) {
  // Never use the actual request as a focus test or send Enter here.
  await page.keyboard.type('sky', { delay: 100 })
  await page.waitForTimeout(350)
  await page.keyboard.press('Meta+a', { delay: 120 })
}
