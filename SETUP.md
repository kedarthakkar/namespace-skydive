# Set up namespace-skydive

After setup, [send one line in your saved Cloud environment](README.md). The longer prompts here are for setup or supervised checks.

## Choose your starting point

- **New to Namespace?** Check the [requirements](#prerequisites), then use [First-time setup](#first-time-setup). That prompt installs the skill and provisions the Mac if your inventory is empty.
- **Already have a configured Mac?** Go straight to [unattended Cloud setup](UNATTENDED.md). To try a supervised task first, use [Existing Mac](#existing-mac).
- **Just want to install and test the software?** Use [Install the skill](#install-the-skill). You can do this before opening a Namespace account.

## Install the skill

Paste this into a fresh Linux Codex chat with [Node 24 and the required tools](#prerequisites). It installs the skill and checks its dependencies without signing in, creating a Mac or authorizing spending.

```text
Install namespace-skydive in this Codex environment. Clone
https://github.com/kedarthakkar/namespace-skydive.git into
~/.agents/skills/namespace-skydive. Leave any existing installation untouched.
From the new directory, run bash scripts/setup.sh prepare and npm test.
Report whether the dependencies and tests passed. Do not sign in, access
a Mac, start compute or print credentials.
```

If you prefer a shell, use this equivalent block in a fresh Linux home.

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git "$HOME/.agents/skills/namespace-skydive" &&
  cd "$HOME/.agents/skills/namespace-skydive" &&
  bash scripts/setup.sh prepare &&
  npm test
```

Look for `Dependencies ready` and zero test failures. An installation in one chat may be absent from another. To reuse the skill across chats, [save the prepared Cloud environment](UNATTENDED.md) once your Mac is ready.

## Prerequisites

- **Namespace account and quota.** Your workspace needs access to private macOS Devboxes and a persistent volume limit of **at least 650 GiB per volume**. The skill requests exactly 650 GiB for the default macOS Tahoe image with `WHOLE_SYSTEM` persistence. If your quota is lower, ask Namespace support to raise it before provisioning.
- **Mac capacity.** Allow one private Medium ARM64 Mac with 6 vCPUs, 14 GiB RAM and macOS Tahoe 26.x. The default region is Illinois (`ord`), with Northern Virginia (`iad`) as an alternative. The skill checks existing Devboxes before creating one.
- **Codex environment.** Use Linux x86_64 or arm64 with Node.js 24, npm, Git, curl, tar, gzip and GNU coreutils. Setup installs the [Namespace Devbox CLI](https://github.com/namespacelabs/devbox/releases/tag/v0.0.216) if missing. Use system Chromium when available. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. Tesseract is optional for screen hints. ImageMagick is optional for private screenshot previews. Check the [Cloud network requirements](UNATTENDED.md#network-access). The remote Mac also needs access to the official OpenAI app download.
- **Account and consent.** Use a ChatGPT account with Skydive access. On first use, sign in privately on the remote Mac and enable Accessibility and Screen & System Audio Recording for Skydive. Keep the Mac and its disk private.
- **Budget.** Check [Namespace pricing](https://namespace.so/pricing) and set a compute limit before starting. Allow time for boot and shutdown. **Used storage remains billable while the Mac is stopped.**

## Supervised setup

Choose **one** prompt below. Each authorizes **up to $5 in compute** for that run. Only the first permits creating a new Mac and incurring new storage charges. Review [pricing](https://namespace.so/pricing) before sending it. Use a private chat without unattended mode or a runtime token binding. A saved unattended environment deliberately blocks interactive sign-in and Mac creation.

Have your Namespace account open in a browser. If prompted, compare the verification codes and approve the matching one promptly. The link can expire in about two minutes. Never send passwords or tokens in chat.

### First-time setup

Use this once for a new Mac. During the private desktop handoff, sign in to ChatGPT on the remote Mac. Tell Codex when you have disconnected so it can finish Skydive permission setup.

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
650 GiB of whole-system storage and ongoing storage charges. Only then run
node scripts/provision.mjs create. If a Devbox already exists, run
bash scripts/setup.sh existing and use only a verified, stopped match.
Never replace a Devbox or treat an error as an empty inventory.

Spend up to $5 on compute for this run. Start the Mac, install ChatGPT if needed, and
guide me through private sign-in and Skydive permissions. Have Skydive check the
opening hours of the National Air and Space Museum in Washington, DC on the official
Smithsonian website. Reconnect to the desktop, verify the hours against the visible
source and include the source link.

Use only Skydive for the lookup. If blocked, report the exact blocker without
substituting web search or other automation. Stop the Mac you started even if the task
fails, confirm shutdown and keep the persistent disk.
```

After the first successful run, [configure unattended use](UNATTENDED.md). Keep the persistent disk so subsequent starts can reuse the app and permissions.

### Existing Mac

Use this for a supervised check in a new or unconfigured chat. If your saved environment is already working, use the [one-line command](README.md) instead.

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

Use my existing stopped private Namespace Mac. Do not create or replace a Devbox.
Stop if the Mac is active or there is unfinished work.

Spend up to $5 on compute for this run. Have Skydive check the opening hours of the
National Air and Space Museum in Washington, DC on the official Smithsonian website.
Reconnect to the desktop, verify the hours against the visible source and include the
source link.

Use only Skydive for the lookup. If blocked, report the exact blocker without
substituting web search or other automation. Stop the Mac you started even if the task
fails, confirm shutdown and keep the persistent disk.
```

## Manual inventory checks

These shell alternatives check inventory without starting compute. Use one in a fresh environment. If already installed, run only the setup command from the skill directory.

**First-time installation and inventory check**

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git "$HOME/.agents/skills/namespace-skydive" &&
  cd "$HOME/.agents/skills/namespace-skydive" &&
  bash scripts/setup.sh inventory
```

**Installation with an existing Mac**

```sh
git clone https://github.com/kedarthakkar/namespace-skydive.git "$HOME/.agents/skills/namespace-skydive" &&
  cd "$HOME/.agents/skills/namespace-skydive" &&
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

## Troubleshooting

If the skill is absent from the menu, open a new chat in the saved environment. Ask Codex to read `~/.agents/skills/namespace-skydive/SKILL.md` directly and [run the preflight](UNATTENDED.md#4-save-and-check-a-fresh-chat). If that file is missing, check the [saved installer](UNATTENDED.md#upgrade-a-saved-environment). For a project installation, look under `.agents/skills/namespace-skydive`. Keep the scripts, package.json and package-lock.json together. Avoid copying node_modules between machines.

- Run `node scripts/session.mjs cost` to see estimated cumulative compute cents in the current environment. A new Cloud computer has no previous ledger. Deduct spending elsewhere before specifying the cap.
- Run `node scripts/provision.mjs` to check the bound target without touching the desktop. After a provider idle shutdown, use `node scripts/session.mjs stop` to close an outstanding ledger before another authorized start. The estimate conservatively includes elapsed time until this check.
- A private handoff persists across processes. Do not clear it until the user confirms they have finished signing in and disconnected.
- If a guest command fails to reach the Namespace gateway, use the Terminal workflow in SKILL.md. It checks the transferred script before running it. The SDK install command is optional.
- Before the agent types a request, the interactive viewer selects a short focus marker. The agent must see it highlighted inside Skydive. If the first connection drops keystrokes, reconnect and repeat the probe before drafting. After a disconnect, an existing draft cannot be submitted in a different viewer.
- The OCR helper requires a nearby permission request before treating an Accessibility or Screen Recording label as a permission hint. Always inspect the screen.
- Use `node scripts/preview.mjs 1200` for a smaller screenshot or add a crop such as `1400x500+580+0`. The next capture, handoff or shutdown clears managed images. Avoid external copies. For a local cleanup after an interruption, run `node scripts/session.mjs clean` without touching the Mac.
- A failed or truncated draft must be inspected. Clear the text in the overlay only after confirming it was never submitted. Do not remove a sent marker to retry. Never include private screenshots in Git.
- If shutdown cannot be verified, use the Namespace console to check for running compute. Check the immutable ID before any intervention. Storage and snapshots may remain billable while stopped.

## Limits

Use one operator and one task at a time. The disk can retain signed-in sessions and personal data. No public desktop endpoint is created. Local timers depend on a running Cloud environment. Namespace idle shutdown is a fallback. Estimates exclude storage, taxes and rate changes. Check the provider console after interruptions. Provisioning, compute and retained storage can incur charges. The skill keeps the disk after shutdown. Keep the task text to one line of up to 1,000 printable ASCII characters.

## Verification

Run `npm test` after installation to check target selection, budget enforcement, submission safeguards, sign-in isolation and screen hints. These tests do not start a Mac.

For a live check, follow [the cold restart procedure](SKILL.md#whole-system-acceptance-test), then have a fresh Codex chat perform a task. Confirm that the app opens without setup, Skydive acts on the Mac, and the result matches the visible source after reconnecting. Verify shutdown in Namespace.

### What the portability test covered

A fresh agent cloned the public repo into an isolated Linux container with Node 24, Chromium and a read-only Namespace credential. It started without the CLI, npm dependencies, local machine ID or session history. Setup installed dependencies and discovered the stopped Mac. The agent restarted it, submitted a task to Skydive, reconnected, checked the result against the official source and confirmed shutdown.

In a clean container without credentials, setup returned the real CLI verification link and code before approval. Without a completed approval, the CLI reported HTTP 524 after about 125 seconds. That timing can vary. Automated tests simulate approval, cancellation and timeout. Completing a fresh browser sign-in still requires the account holder.
