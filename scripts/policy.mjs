export function minutes(cap, rate, spent, reserve = 10) {
  const mins =
    Math.floor((Number(cap) - spent) / Number(rate)) - Number(reserve)
  if (
    !Number.isSafeInteger(+cap) ||
    !Number.isSafeInteger(+rate) ||
    !Number.isSafeInteger(+reserve) ||
    +reserve < 3 ||
    +rate < 1 ||
    !Number.isSafeInteger(spent) ||
    spent < 0 ||
    mins < 1 ||
    mins > 1440
  )
    throw Error('budget')
  return mins
}
export function draft(text) {
  return (
    typeof text === 'string' && /^[ -~]{1,1000}$/.test(text) && !!text.trim()
  )
}
export function classify(text) {
  if (/sign in to chatgpt|continue to sign in|log in to chatgpt/i.test(text))
    return 'login'
  if (
    /screen (?:& system audio )?recording|accessibility|screen capture/i.test(
      text,
    )
  )
    return 'check-permissions'
  if (/approve|needs your attention|take over|allow access/i.test(text))
    return 'needs-review'
  if (/working|thinking|stop task|in progress\.\.\./i.test(text))
    return 'working'
  if (
    /task complete|finished|completed|final answer|no (?:nba )?games (?:are )?(?:currently )?(?:live|in progress)/i.test(
      text,
    )
  )
    return 'inspect-result'
  return 'inspect-screen'
}

export function isColdRestart(baseline, current, session) {
  return Boolean(
    baseline?.first &&
      baseline.id &&
      baseline.id === current.id &&
      baseline.at < baseline.stopped &&
      current.instanceId &&
      current.instanceId !== baseline.first &&
      session?.instance === current.instanceId &&
      session.id === current.id &&
      !session.end &&
      session.start >= baseline.stopped,
  )
}
