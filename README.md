# namespace-skydive

Run a task with OpenAI Skydive on a private Namespace Mac from a Linux Codex Cloud workspace. Cloud must stay active during execution. Your laptop can sleep once the remote Mac is signed in and permissions are set. Whole-system persistence retained the app, login and Skydive permissions across a tested cold start. Expired sessions, updates or revoked permissions may still require private sign-in or consent.

## Start in a new Codex chat

A new chat may use a different Cloud computer. Your Mac can still be signed in even when that computer lacks the skill or Namespace credentials.

**Already have a persistent Mac?** Paste this prompt into a Codex chat with shell and network access. Adjust the task and $5 compute limit before sending.

```text
Use namespace-skydive. If missing, clone https://github.com/kedarthakkar/namespace-skydive.git into ~/.agents/skills/namespace-skydive. If the installed copy lacks scripts/setup.sh, clone the current release into a new temporary directory and use it without overwriting the old copy. Read SKILL.md directly from the selected directory even if the catalog lacks it. Run bash scripts/setup.sh existing from there. If Namespace needs authentication, start the login flow yourself, give me the verification link and code, then wait and continue after I approve.

Use my existing private Namespace Mac. Do not create or replace a Devbox. Spend up to $5 on compute for this run. Have Skydive check the official Smithsonian website for the opening hours of the National Air and Space Museum in Washington, DC. Reconnect to the desktop, verify the hours against the visible source and include the source link.

Use only Skydive for the lookup. If blocked, report the exact blocker without substituting web search or other automation. Stop the Mac after the run, confirm shutdown and keep the persistent disk.
```

**First time provisioning a Mac?** Review the [prerequisites](#prerequisites) and storage costs first. If you authorize creation, change `setup.sh existing` to `setup.sh inventory` and replace the first two sentences of the second paragraph with “Check my Namespace inventory. If it is empty, create a private Mac with 650 GiB of whole-system storage. Otherwise, verify the existing Mac before using it.”

## Prerequisites

- **Namespace account and quota.** Your workspace needs access to private macOS Devboxes and a persistent volume limit of **at least 650 GiB per volume**. The skill requests exactly 650 GiB for the default macOS Tahoe image with `WHOLE_SYSTEM` persistence. A 600 GiB limit is too low. Ask Namespace support to raise the workspace limit before provisioning. In the tested Developer trial, raising the quota resolved the issue without a plan upgrade. Check your own workspace limits.
- **Mac capacity.** Allow one private Medium ARM64 Mac with 6 vCPUs, 14 GiB RAM and macOS Tahoe 26.x. The default region is Illinois (`ord`), with Northern Virginia (`iad`) as an alternative. The skill checks existing Devboxes before creating one.
- **Codex environment.** Use Linux with Node.js 24, npm, Git, the [Namespace Devbox CLI](https://get.namespace.so/devbox/install.sh) and curl. Use system Chromium when available. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. Tesseract is optional for screen hints. Allow network access to Namespace, npm and the official OpenAI app download.
- **Account and consent.** Use a ChatGPT account with Skydive access. On first use, sign in privately on the remote Mac and enable Accessibility and Screen & System Audio Recording for Skydive. Keep the Mac and its disk private.
- **Budget.** Check [Namespace pricing](https://namespace.so/pricing) and set a compute limit before starting. Allow time for boot and shutdown. **Used storage remains billable while the Mac is stopped.**

## Install

For a personal installation, run these commands in the Codex environment. For a project installation, use the project's `.agents/skills/namespace-skydive` directory instead. Set `NODE_USE_ENV_PROXY=1` if your network requires an environment proxy.

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git ~/.agents/skills/namespace-skydive
cd ~/.agents/skills/namespace-skydive
bash scripts/setup.sh existing
npm test
```

Use `bash scripts/setup.sh inventory` instead if you do not yet have a Mac. Neither command starts compute. Setup installs missing npm dependencies and the Namespace CLI (0.0.216 via the official installer), then checks browser startup. If system Chromium is absent, setup downloads Chromium through Playwright. A minimal Linux image may still need browser system libraries.

### Namespace sign-in across environments

The remote Mac stores ChatGPT and macOS permissions. The Linux computer running Codex needs its own Namespace login to reach that Mac. A public clone contains no credentials.

- **Interactive login** — Setup starts the CLI's browser flow when needed. Open the private link, check that the codes match and approve. Leave setup running. It checks login again before discovery. If the link expires, retry setup.
- **Reuse** — Keep the same private Codex home, or use a trusted environment's secret manager to mount an authorized Namespace user token file read-only at `$HOME/.config/ns/token.json` before setup. Only use an environment you trust with that account. Leave the parent directory writable for the CLI cache. A token can expire or be revoked. The SDK's `NSC_TOKEN_FILE` alone did not authenticate the tested Devbox CLI. Never paste tokens into chat, Git, images or logs.
- **Discovery** — With no local binding, existing mode accepts one stopped private Devbox named `namespace-skydive` matching the documented settings. If the inventory is ambiguous, incomplete or active, verify the target and any running work before manual binding. Local budget and submission history do not follow the Mac. Never run two operators concurrently.

See [SKILL.md](SKILL.md) for the full runbook.

## Use

When the skill is already available, use a shorter prompt and replace the bracketed budget with your limit.

> Use namespace-skydive to check the opening hours on the official website of the Smithsonian National Air and Space Museum in Washington, DC. Verify the hours after reconnecting and include the source. Spend up to [amount] on compute. Stop the Mac afterward and keep the disk.

For a local task, ask Skydive to create a new TextEdit document on the remote Mac and verify its contents. Keep the request to one line of up to 1,000 printable ASCII characters.

## Limits

Use one operator and one task at a time. The disk can retain signed-in sessions and personal data. No public desktop endpoint is created. Local timers depend on a running Cloud environment. Namespace idle shutdown is a fallback. Estimates exclude storage, taxes and rate changes. Check the provider console after interruptions. The helper does not purchase services or delete disks.

## Discovery and troubleshooting

If Codex reports the skill is unavailable, use the [new chat prompt](#start-in-a-new-codex-chat). For an existing installation, point Codex directly to `~/.agents/skills/namespace-skydive/SKILL.md` or the project’s `.agents/skills/namespace-skydive/SKILL.md`. The installed folder must include scripts, package.json and package-lock.json. Avoid copying node_modules between machines.

- Run `node scripts/session.mjs cost` to see estimated cumulative compute cents in the current environment. A new Cloud computer has no previous ledger. Deduct spending elsewhere before specifying the cap.
- Run `node scripts/provision.mjs` to check the bound target without touching the desktop. After a provider idle shutdown, use `node scripts/session.mjs stop` to close an outstanding ledger before another authorized start. The estimate conservatively includes elapsed time until this check.
- A private handoff persists across processes. Do not clear it until the user confirms they have finished signing in and disconnected.
- If a guest command fails to reach the Namespace gateway, use the Terminal workflow in SKILL.md. It checks the transferred script before running it. The SDK install command is optional.
- A failed or truncated draft must be inspected. Clear the text in the overlay only after confirming it was never submitted. Do not remove a sent marker to retry. Never include private screenshots in Git.
- If shutdown cannot be verified, use the Namespace console to check for running compute. Check the immutable ID before any intervention. Storage and snapshots may remain billable while stopped.

## Verification

Run `npm test` after installation to check target selection, budget enforcement, submission safeguards, sign-in isolation and screen hints. These tests do not start a Mac.

For a live check, follow [the cold restart procedure](SKILL.md#whole-system-acceptance-test), then have a fresh Codex chat perform a task. Confirm that the app opens without setup, Skydive acts on the Mac, and the result matches the visible source after reconnecting. Verify shutdown in Namespace.

### What the portability test covered

A fresh agent cloned the public repo into an isolated Linux container with Node 24, Chromium and a read-only Namespace credential. It started without the CLI, npm dependencies, local machine ID or session history. Setup installed dependencies and discovered the stopped Mac. The agent restarted it, submitted a task to Skydive, reconnected, checked the result against the official source and confirmed shutdown.

A separate run with no Namespace credentials reached the real verification link and code. The browser approval step requires the account holder. Automated tests simulate approval, cancellation and failed reauthentication. They do not prove the account holder has authorized a new computer.
