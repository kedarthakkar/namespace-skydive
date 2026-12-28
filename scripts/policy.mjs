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
  if (/task complete|finished|completed|final answer/i.test(text))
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

// A standing per-run limit may be reduced, never increased, by the request.
export function runBudget(env, spent, requested) {
  const cents = (value) => {
    if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(+value))
      throw Error('budget')
    return +value
  }
  const limit = cents(env.NAMESPACE_SKYDIVE_LIMIT_CENTS)
  const rate = cents(env.NAMESPACE_SKYDIVE_RATE_CENTS)
  const cap =
    spent +
    (requested === undefined ? limit : Math.min(limit, cents(requested)))
  minutes(cap, rate, spent, 3)
  return { cap, rate }
}
