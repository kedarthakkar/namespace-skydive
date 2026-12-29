# namespace-skydive

Run a task with OpenAI Skydive on a private Namespace Mac from a Linux Codex Cloud workspace. Cloud must stay active during execution. Your laptop can sleep once the remote Mac is signed in and permissions are set. Whole-system persistence retained the app, login and Skydive permissions across a tested cold start. Expired sessions, updates or revoked permissions may still require private sign-in or consent.

## Unattended use

For an existing signed-in Mac, follow the [one-time private Cloud setup](UNATTENDED.md). It installs the skill in a saved environment and uses a personal Namespace credential and per-task spending limit. Select that environment for future chats, then ask directly.

```text
Use namespace-skydive to check the opening hours of the National Air and Space
Museum in Washington, DC on the official Smithsonian website.
```

Unattended mode never opens browser login or creates a replacement Mac. If the credential expires, refresh it in private settings. Use the interactive prompts below for initial setup or a supervised environment.

**Already using a saved environment?** If setup says `devbox release v0.0.216 was not found`, [update the saved install script](UNATTENDED.md#upgrade-a-saved-environment). That older installer reports a missing release even when the network blocks its checksum request. Updating a workspace checkout alone leaves the installed skill pinned to its original revision.

## Start in a new Codex chat

Choose [First-time setup](#first-time-setup) or [Existing Mac](#existing-mac) and paste the full prompt into a Codex chat with shell and network access. Both examples authorize **up to $5 in compute** and keep the disk after shutdown. Have your Namespace account open in a browser. A new chat may need its own login even if ChatGPT is signed in on the Mac. The verification request can time out in about two minutes.

### First-time setup

Use this prompt to provision your first Mac. Check the [prerequisites](#prerequisites) first. Your workspace needs a volume quota of **at least 650 GiB**, and [storage charges](https://namespace.so/pricing) continue while the Mac is stopped.

```text
Use namespace-skydive. If missing, clone
https://github.com/kedarthakkar/namespace-skydive.git into
~/.agents/skills/namespace-skydive. If the installed copy lacks scripts/input.mjs,
clone the repo into a new temporary directory and use that copy. Read SKILL.md
directly and follow it even if the skill is missing from the catalog.

Run bash scripts/setup.sh inventory by itself from the skill directory. If it
returns NAMESPACE_LOGIN_PENDING (exit 42), immediately send me the clickable
verification link and matching code BEFORE waiting. Then run
bash scripts/setup.sh inventory --wait in the same environment and continue on
success. If it times out, wait until I am ready before issuing a new link.

If setup reports "No existing Devbox", I authorize one private Mac with
650 GiB of whole-system storage. Only then run node scripts/provision.mjs create. If a
Devbox already exists, run bash scripts/setup.sh existing and use only a verified
match. Never replace a Devbox or treat an error as an empty inventory.

Spend up to $5 on compute for this run. Start the Mac, install ChatGPT if needed, and
guide me through private sign-in and Skydive permissions. Have Skydive check the
opening hours of the National Air and Space Museum in Washington, DC on the official
Smithsonian website. Reconnect to the desktop, verify the hours against the visible
source and include the source link.

Use only Skydive for the lookup. If blocked, report the exact blocker without
substituting web search or other automation. Stop the Mac you started even if the task
fails, confirm shutdown and keep the persistent disk.
```

### Existing Mac

Use this prompt to reconnect to your persistent Mac without creating another one.

```text
Use namespace-skydive. If missing, clone
https://github.com/kedarthakkar/namespace-skydive.git into
~/.agents/skills/namespace-skydive. If the installed copy lacks scripts/input.mjs,
clone the repo into a new temporary directory and use that copy. Read SKILL.md
directly and follow it even if the skill is missing from the catalog.

Run bash scripts/setup.sh existing by itself from the skill directory. If it
returns NAMESPACE_LOGIN_PENDING (exit 42), immediately send me the clickable
verification link and matching code BEFORE waiting. Then run
bash scripts/setup.sh existing --wait in the same environment and continue on
success. If it times out, wait until I am ready before issuing a new link.

Use my existing private Namespace Mac. Do not create or replace a Devbox.

Spend up to $5 on compute for this run. Have Skydive check the opening hours of the
National Air and Space Museum in Washington, DC on the official Smithsonian website.
Reconnect to the desktop, verify the hours against the visible source and include the
source link.

Use only Skydive for the lookup. If blocked, report the exact blocker without
substituting web search or other automation. Stop the Mac after the run, confirm
shutdown and keep the persistent disk.
```

## Prerequisites

- **Namespace account and quota.** Your workspace needs access to private macOS Devboxes and a persistent volume limit of **at least 650 GiB per volume**. The skill requests exactly 650 GiB for the default macOS Tahoe image with `WHOLE_SYSTEM` persistence. A 600 GiB limit is too low. Ask Namespace support to raise the workspace limit before provisioning. In the tested Developer trial, raising the quota resolved the issue without a plan upgrade. Check your own workspace limits.
- **Mac capacity.** Allow one private Medium ARM64 Mac with 6 vCPUs, 14 GiB RAM and macOS Tahoe 26.x. The default region is Illinois (`ord`), with Northern Virginia (`iad`) as an alternative. The skill checks existing Devboxes before creating one.
- **Codex environment.** Use Linux x86_64 or arm64 with Node.js 24, npm, Git, curl, tar, gzip and GNU coreutils. Setup installs the [Namespace Devbox CLI](https://github.com/namespacelabs/devbox/releases/tag/v0.0.216) if missing. Use system Chromium when available. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. Tesseract is optional for screen hints. ImageMagick is optional for private screenshot previews. Check the [Cloud network requirements](UNATTENDED.md#network-access). The remote Mac also needs access to the official OpenAI app download.
- **Account and consent.** Use a ChatGPT account with Skydive access. On first use, sign in privately on the remote Mac and enable Accessibility and Screen & System Audio Recording for Skydive. Keep the Mac and its disk private.
- **Budget.** Check [Namespace pricing](https://namespace.so/pricing) and set a compute limit before starting. Allow time for boot and shutdown. **Used storage remains billable while the Mac is stopped.**

## Install

The chat prompts above handle installation. For manual installation in a fresh Codex environment, choose one block below. Neither block creates a Mac or starts compute.

**First-time installation and inventory check**

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git ~/.agents/skills/namespace-skydive
cd ~/.agents/skills/namespace-skydive
bash scripts/setup.sh inventory
```

**Installation with an existing Mac**

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git ~/.agents/skills/namespace-skydive
cd ~/.agents/skills/namespace-skydive
bash scripts/setup.sh existing
```

For a project installation, use the project's `.agents/skills/namespace-skydive` directory. Set `NODE_USE_ENV_PROXY=1` if your network requires an environment proxy.

If setup returns **exit 42**, open the printed link promptly and approve only if the code matches. The CLI waits in the background. Resume in the same environment with `bash scripts/setup.sh inventory --wait` for the first block or `bash scripts/setup.sh existing --wait` for the second. Run `npm test` after setup succeeds.

Setup installs missing npm dependencies and verifies the official Devbox 0.0.216 archive against a pinned SHA-256 digest before installing it in `~/.local/bin`. It reuses an existing Namespace CLI on PATH. Run `bash scripts/setup.sh prepare` to test installation and browser startup without signing in or accessing a Mac. If system Chromium is absent, setup downloads Chromium through Playwright. A minimal Linux image may still need browser system libraries.

### Namespace sign-in across environments

The remote Mac stores ChatGPT and macOS permissions. The Linux computer running Codex needs its own Namespace login to reach that Mac. A public clone contains no credentials.

- **Interactive login** — Setup returns the link and code before the CLI finishes. Keep the Cloud environment running while you approve. The wait command rechecks authentication before discovery. If you see **HTTP 524**, the request timed out. When ready, run setup again without `--wait` to get a fresh link. Use only the latest link and code. If no link appeared, check the CLI and network connection.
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
- Before the agent types a request, the interactive viewer selects a short focus marker. The agent must see it highlighted inside Skydive. If the first connection drops keystrokes, reconnect and repeat the probe before drafting. After a disconnect, an existing draft cannot be submitted in a different viewer.
- The OCR helper requires a nearby permission request before treating an Accessibility or Screen Recording label as a permission hint. Always inspect the screen.
- Use `node scripts/preview.mjs 1200` for a smaller screenshot or add a crop such as `1400x500+580+0`. The next capture, handoff or shutdown clears managed images. Avoid external copies. For a local cleanup after an interruption, run `node scripts/session.mjs clean` without touching the Mac.
- A failed or truncated draft must be inspected. Clear the text in the overlay only after confirming it was never submitted. Do not remove a sent marker to retry. Never include private screenshots in Git.
- If shutdown cannot be verified, use the Namespace console to check for running compute. Check the immutable ID before any intervention. Storage and snapshots may remain billable while stopped.

## Verification

Run `npm test` after installation to check target selection, budget enforcement, submission safeguards, sign-in isolation and screen hints. These tests do not start a Mac.

For a live check, follow [the cold restart procedure](SKILL.md#whole-system-acceptance-test), then have a fresh Codex chat perform a task. Confirm that the app opens without setup, Skydive acts on the Mac, and the result matches the visible source after reconnecting. Verify shutdown in Namespace.

### What the portability test covered

A fresh agent cloned the public repo into an isolated Linux container with Node 24, Chromium and a read-only Namespace credential. It started without the CLI, npm dependencies, local machine ID or session history. Setup installed dependencies and discovered the stopped Mac. The agent restarted it, submitted a task to Skydive, reconnected, checked the result against the official source and confirmed shutdown.

In a clean container without credentials, setup returned the real CLI verification link and code before approval. Without a completed approval, the CLI reported HTTP 524 after about 125 seconds. That timing can vary. Automated tests simulate approval, cancellation and timeout. Completing a fresh browser sign-in still requires the account holder.
