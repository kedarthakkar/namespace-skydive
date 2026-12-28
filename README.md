# namespace-skydive

Run a task with OpenAI Skydive on a private Namespace Mac from a Linux Codex Cloud workspace. Cloud must stay active during execution. Your laptop can sleep once the remote Mac is signed in and permissions are set. Whole-system persistence retained the app, login and Skydive permissions across a tested cold start. Expired sessions, updates or revoked permissions may still require private sign-in or consent.

## Install

Place this folder under the repository's .agents/skills/namespace-skydive or under ~/.agents/skills/namespace-skydive for personal use. Start a new chat there. Use Node.js 24, npm, Chromium (set CHROMIUM to its executable if outside /usr/bin), and the [Namespace Devbox CLI](https://get.namespace.so/devbox/install.sh). Run from the skill folder.

```sh
export NODE_USE_ENV_PROXY=1
npm ci --ignore-scripts
npm test
devbox auth check-login || devbox login --browser=false
node scripts/provision.mjs
```

Complete the CLI verification in a private browser. Never paste secrets into chat. Confirm Namespace pricing, the user's limit and storage charges before starting. See [SKILL.md](SKILL.md) for the full runbook.

## Examples

- Use namespace-skydive to get all live NBA scores, quarter, clock and observation time. Verify against the live scoreboard.
- Use namespace-skydive to save a unique nonce in a new TextEdit plain text file on the remote Desktop. Verify the content after reconnecting.

## Limits

Only one operator and one task at a time. The default Tahoe image needs a 650 GiB whole-system volume. A workspace capped at 600 GiB needs a quota increase. The disk can retain account sessions and other personal data. Keep it private and confirm retention after a cold start. Namespace bills used storage even when stopped. See [pricing](https://namespace.so/pricing). No public desktop endpoint is created. Local timers depend on a running Cloud environment. Namespace idle shutdown is a fallback. Estimates exclude storage, taxes and rate changes. Check the provider console after interruptions. The helper does not purchase services or delete disks.

## Discovery and troubleshooting

If the Cloud skill catalog is cached, name the skill and include the relative path to .agents/skills/namespace-skydive/SKILL.md. The installed folder must include scripts, package.json and package-lock.json. Avoid copying node_modules between machines.

- Run `node scripts/session.mjs cost` to see estimated cumulative compute cents in the current environment. A new Cloud computer has no previous ledger. Deduct spending elsewhere before specifying the cap.
- Run `node scripts/provision.mjs` to check the bound target without touching the desktop. After a provider idle shutdown, use `node scripts/session.mjs stop` to close an outstanding ledger before another authorized start. The estimate conservatively includes elapsed time until this check.
- A private handoff persists across processes. Do not clear it until the user confirms they have finished signing in and disconnected.
- If a guest command fails to reach the Namespace gateway, use the Terminal workflow in SKILL.md. It checks the transferred script before running it. The SDK install command is optional.
- A failed or truncated draft must be inspected. Clear the text in the overlay only after confirming it was never submitted. Do not remove a sent marker to retry. Never include private screenshots in Git.
- If shutdown cannot be verified, use the Namespace console to check for running compute. Check the immutable ID before any intervention. Storage and snapshots may remain billable while stopped.

## Test scope

Run `npm test` offline after installation. The tests check target restrictions, budgets, single submission, sign-in isolation and screen classification. A release also needs a fresh Codex chat to submit a real task to Skydive and verify the outcome on the remote desktop after disconnecting and reconnecting.

## Live verification runbook

Tested on Node 24 and Namespace devbox 0.0.216. The same private 650 GiB whole-system Tahoe Devbox was shut down and started with a new instance ID. ChatGPT reopened signed in. A fresh Codex agent found this skill, connected to the restarted Mac and used Skydive to check ESPN’s NBA scoreboard without reinstalling, signing in or granting permissions again. The first draft stayed empty. After reconnecting, the agent verified the draft, submitted once, reconnected to verify the result and shut down the Mac. The test covered a scoreboard with upcoming games only.

The restart was supervised separately from the fresh agent’s task. For future cold starts, give Codex an authorized compute limit and allow time for startup and shutdown. For example, “Use namespace-skydive on my existing private Mac to check live NBA scores. You may spend up to $2 on compute for this run. Stop the Mac afterward and keep the disk.” Adjust the amount for your budget and current pricing.

1. Inspect a new screen with `node scripts/observe.mjs`. Start `node scripts/desktop.mjs interactive` in a PTY and wait for the PNG path.
2. Click the center of the Skydive Dock icon using the coordinates from that screen. Send `open` for Control+Space. Confirm Skydive in the menu bar. Keep this connection open.
3. Send one line beginning with `draft ` and the request. Inspect the text in the top-center overlay. If it stays empty, check other windows for misdirected text. Clear only your own unsent text. Follow the discard procedure in SKILL.md, send `key Escape`, then `quit` and reconnect before redrafting.
4. Send `key Meta+a` and inspect the highlighted text. Send `key ArrowRight` and verify the caret. Send `submit verified` once. Watch for the task title and Stop button. The viewer disconnects automatically.
5. Reconnect with `node scripts/observe.mjs`. Compare the final Skydive response to the source. For a live game the clock can advance between readings. Keep both timestamps when reporting a discrepancy. Record the result and shut down as described in SKILL.md.
