# namespace-skydive

Run a task with OpenAI Skydive on a private Namespace Mac from a Linux Codex Cloud workspace. Cloud must stay active during execution. Your laptop can sleep once the remote Mac is signed in and permissions are set. Whole-system persistence retained the app, login and Skydive permissions across a tested cold start. Expired sessions, updates or revoked permissions may still require private sign-in or consent.

## Prerequisites

- **Namespace account and quota.** Your workspace needs access to private macOS Devboxes and a persistent volume limit of **at least 650 GiB per volume**. The skill requests exactly 650 GiB for the default macOS Tahoe image with `WHOLE_SYSTEM` persistence. A 600 GiB limit is too low. Ask Namespace support to raise the workspace limit before provisioning. In the tested Developer trial, raising the quota resolved the issue without a plan upgrade. Check your own workspace limits.
- **Mac capacity.** Allow one private Medium ARM64 Mac with 6 vCPUs, 14 GiB RAM and macOS Tahoe 26.x. The default region is Illinois (`ord`), with Northern Virginia (`iad`) as an alternative. The skill checks existing Devboxes before creating one.
- **Codex environment.** Use Linux with Node.js 24, npm, Git, the [Namespace Devbox CLI](https://get.namespace.so/devbox/install.sh) and Chromium. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. Tesseract is optional for screen hints. Allow network access to Namespace, npm and the official OpenAI app download.
- **Account and consent.** Use a ChatGPT account with Skydive access. On first use, sign in privately on the remote Mac and enable Accessibility and Screen & System Audio Recording for Skydive. Keep the Mac and its disk private.
- **Budget.** Check [Namespace pricing](https://namespace.so/pricing) and set a compute limit before starting. Allow time for boot and shutdown. **Used storage remains billable while the Mac is stopped.**

## Install

For a personal installation, run these commands in the Codex environment. For a project installation, use the project's `.agents/skills/namespace-skydive` directory instead. Set `NODE_USE_ENV_PROXY=1` if your network requires an environment proxy.

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git ~/.agents/skills/namespace-skydive
cd ~/.agents/skills/namespace-skydive
npm ci --ignore-scripts
npm test
devbox auth check-login || devbox login --browser=false
node scripts/provision.mjs
```

Complete the CLI verification in a private browser. Never paste secrets into chat. Confirm Namespace pricing, the user's limit and storage charges before starting. See [SKILL.md](SKILL.md) for the full runbook.

## Use

Start a fresh Codex chat and replace the bracketed budget with your limit.

> Use namespace-skydive to check the opening hours on the official website of the Smithsonian National Air and Space Museum in Washington, DC. Verify the hours after reconnecting and include the source. Spend up to [amount] on compute. Stop the Mac afterward and keep the disk.

For a local task, ask Skydive to create a new TextEdit document on the remote Mac and verify its contents. Keep the request to one line of up to 1,000 printable ASCII characters.

## Limits

Use one operator and one task at a time. The disk can retain signed-in sessions and personal data. No public desktop endpoint is created. Local timers depend on a running Cloud environment. Namespace idle shutdown is a fallback. Estimates exclude storage, taxes and rate changes. Check the provider console after interruptions. The helper does not purchase services or delete disks.

## Discovery and troubleshooting

If the Cloud skill catalog is cached, name the skill and include the relative path to .agents/skills/namespace-skydive/SKILL.md. The installed folder must include scripts, package.json and package-lock.json. Avoid copying node_modules between machines.

- Run `node scripts/session.mjs cost` to see estimated cumulative compute cents in the current environment. A new Cloud computer has no previous ledger. Deduct spending elsewhere before specifying the cap.
- Run `node scripts/provision.mjs` to check the bound target without touching the desktop. After a provider idle shutdown, use `node scripts/session.mjs stop` to close an outstanding ledger before another authorized start. The estimate conservatively includes elapsed time until this check.
- A private handoff persists across processes. Do not clear it until the user confirms they have finished signing in and disconnected.
- If a guest command fails to reach the Namespace gateway, use the Terminal workflow in SKILL.md. It checks the transferred script before running it. The SDK install command is optional.
- A failed or truncated draft must be inspected. Clear the text in the overlay only after confirming it was never submitted. Do not remove a sent marker to retry. Never include private screenshots in Git.
- If shutdown cannot be verified, use the Namespace console to check for running compute. Check the immutable ID before any intervention. Storage and snapshots may remain billable while stopped.

## Verification

Run `npm test` after installation to check target selection, budget enforcement, submission safeguards, sign-in isolation and screen hints. These tests do not start a Mac.

For a live check, follow [the cold restart procedure](SKILL.md#whole-system-acceptance-test), then have a fresh Codex chat perform a task. Confirm that the app opens without setup, Skydive acts on the Mac, and the result matches the visible source after reconnecting. Verify shutdown in Namespace.
