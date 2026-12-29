# Unattended Codex Cloud setup

Use a dedicated private environment for an **existing** Namespace Mac. Complete [first-time setup](SETUP.md#first-time-setup) once to install ChatGPT, sign in and grant Skydive permissions. Stop the Mac and keep the disk. The steps below let a new Linux operator reach that same Mac without a browser login on every task.

Already set up? [Run a task](#5-run-a-task) or [update an older installation](#upgrade-a-saved-environment). A new task in the same saved environment needs only the task request.

## Network access

Use a private Linux environment with Node 24, npm, Git, curl, tar, gzip, GNU coreutils, system Chromium and writable tmpfs at `/dev/shm`. Allow HTTPS to the following destinations in the saved network policy.

| Stage | Hosts |
| --- | --- |
| Install the skill, npm dependencies and CLI | `github.com`, `release-assets.githubusercontent.com`, `registry.npmjs.org` |
| Namespace login and inventory | `private-api.global.namespaceapis.com`, `private-api.iad.namespaceapis.com` |
| Desktop connection | The assigned cluster's compute and gateway hosts, such as `ord4.compute.namespaceapis.com` and `gate.ord4.nscluster.cloud` |

The cluster can vary between starts. For a policy that follows cluster changes, allow `*.namespaceapis.com` and `*.nscluster.cloud` if your environment supports wildcard rules. For a narrower policy, use the exact API and cluster hosts from your environment's network diagnostics. A successful inventory check does not exercise the desktop tunnel. A blocked gateway can first show up after starting the Mac. Keep the Mac's shutdown timer active.

## 1. Install once in a private setup environment

In **Settings → Codex Cloud → Environments**, create a private environment for [this repository](https://github.com/kedarthakkar/namespace-skydive). In its setup chat, paste this once.

```text
Prepare a private Codex Cloud environment for namespace-skydive using
https://github.com/kedarthakkar/namespace-skydive on main. Read UNATTENDED.md.
Use scripts/install-cloud.sh as the Install script. Keep internet access
restricted and include the required domains in the Network access section.
Use Node 24 and system Chromium. Install the skill and verify dependencies.
For the Start skill, direct Codex to read ~/.agents/skills/namespace-skydive/SKILL.md
for requested tasks. Never start a Mac automatically when a chat opens.
Prepare the personal environment variable and spending settings described
in the guide. Leave credential entry and spending amounts to me in settings.
Do not sign in, bind a Mac, print credentials or start compute during setup.
```

Review the draft in the environment editor and apply the changes to the setup chat. You can also configure it manually by pasting the entire [pinned Cloud installer](scripts/install-cloud.sh) into **Scripts → Install script**. The script handles new installations and clean Git copies from this repository or its standard Cloud checkout. It stops on linked directories, unexpected origins or local edits. It skips login and never starts a Mac.

Require `Dependencies ready` before saving the setup. Never include login files, operator history, screenshots or a signed-in home directory in its saved snapshot.

## 2. Supply the Namespace login privately

In **Settings → Codex Cloud → Personal vault → Add**, create a personal variable named `NAMESPACE_SKYDIVE_TOKEN_JSON`. Use the complete JSON contents of your own Namespace CLI user token file as the value. Enter it only in the private settings field. On a trusted Linux computer signed in with `devbox login`, the file is normally `~/.config/ns/token.json`. If necessary, sign in once there. This is a Namespace credential, separate from your ChatGPT login.

In the environment editor, bind the personal value to the same name under **Environment variables**. The CLI must read the JSON directly. An HTTP secret placeholder cannot be used here. The account must have access to the existing private Mac.

**Only bind this credential to a private environment running trusted code.** Programs in an environment with a direct variable can read it. Keep it out of chat, Git, install scripts, command lines, logs and screenshots. Use the narrowest access available. Never run untrusted repositories with this credential.

For a machine with a persistent authorized CLI home, you can omit the JSON variable and reuse that login instead. A normal fresh Cloud machine has no such file. When supplied, the personal JSON takes precedence and a bad value never falls back to a different account.

## 3. Set the spending policy

Add these environment variables. The figures are examples. Choose your own authorized **per-request** limit and verify the [current compute rate](https://namespace.so/pricing) before saving.

| Variable | Example | Meaning |
| --- | --- | --- |
| `NAMESPACE_SKYDIVE_UNATTENDED` | `1` | Disable browser login even if the personal variable is missing. |
| `NAMESPACE_SKYDIVE_LIMIT_CENTS` | `100` | Authorize up to $1 of estimated compute per requested run. |
| `NAMESPACE_SKYDIVE_RATE_CENTS` | `6` | Compute price per minute in cents, rounded up. |

Use positive whole cents. The timer reserves three minutes for shutdown. The example permits 13 minutes before shutdown begins. A lower cap in a task takes precedence. Each new requested run gets a fresh allowance. A local timer triggers shutdown while the Cloud computer stays active. The provider can still bill beyond the estimate. Persisted storage is billed separately even when stopped.

## 4. Save and check a fresh chat

Choose **Save for future chats** in the private setup environment. Wait for publication, then open a new chat using that saved environment. A default chat on another computer does not inherit your personal binding or installed files. Ask Codex to run this preflight only.

```text
Use namespace-skydive for a preflight only. Run bash scripts/setup.sh unattended
in the skill directory. Report authentication, Mac state, task state and budget.
Do not start the Mac, open a login flow or print any credentials.
```

Expect a verified stopped Mac, a budget and no unfinished task. If the catalog has not refreshed, point Codex at `~/.agents/skills/namespace-skydive/SKILL.md`. Verify that the saved environment supplies the personal variable at runtime before relying on it.

## 5. Run a task

```text
$namespace-skydive Check the Washington, DC Air and Space Museum hours on the Smithsonian website.
```

In the Codex composer, you can also type `/`, select **namespace-skydive**, and enter the task. Codex should use the saved policy, start the Mac once, submit to Skydive, reconnect to verify the answer and shut down while retaining the disk. No laptop connection is needed during the run. Only run one task at a time across all chats.

## Upgrade a saved environment

An older installer prints `devbox release v0.0.216 was not found` on any failed checksum request. The current skill verifies the archive locally. It requires no access to the external checksum host. If the download fails, check the reported HTTP status and host. Never skip hash verification.

Paste this in the **setup chat for the saved environment**. Updating the project checkout alone leaves the installed skill pinned.

```text
Update this private environment from https://github.com/kedarthakkar/namespace-skydive
on main. Read the current draft, keep the personal bindings and spend limits, and
replace the Install script with the complete contents of scripts/install-cloud.sh.
Keep existing network access and add github.com, release-assets.githubusercontent.com,
registry.npmjs.org, *.namespaceapis.com and *.nscluster.cloud where missing. Keep the
network restricted. Use the installed SKILL.md for tasks. Test the install script,
then run bash scripts/setup.sh unattended from ~/.agents/skills/namespace-skydive
with the saved runtime bindings if available. Report any missing binding by name.
Do not print secrets, open a login flow, create or start a Mac, or run a paid task.
```

Review the changes, apply them to the setup chat and save for future chats after installation succeeds. Use a fresh chat for the [preflight](#4-save-and-check-a-fresh-chat). If an existing environment is already prepared, no new Namespace login is needed as long as its credential remains valid.

## Share a clean setup

In an eligible [Enterprise workspace](https://developers.openai.com/codex/environments/cloud-environments/#share-within-an-enterprise-workspace), a member with **Manage workspace environments** can make a prepared environment available to colleagues.

1. Prepare a separate clean setup using the [installer](#1-install-once-in-a-private-setup-environment). Run only the dependency check before publication. Run authenticated checks in a fresh task afterward, since they can save a private Mac ID.
2. Review the snapshot and environment-owned values. Exclude CLI login files, screenshots and any previous state in `~/.local/state/namespace-skydive`. Mark `NAMESPACE_SKYDIVE_TOKEN_JSON` as **Personal**. Review compute limits and rates with the people who will use them.
3. Under **Privacy → Who can use**, choose the workspace. Save and publish. Each member supplies their own [personal credential](#2-supply-the-namespace-login-privately) and needs their own [configured Mac](SETUP.md#first-time-setup). Have each member [check a fresh chat](#4-save-and-check-a-fresh-chat) before running a paid task.

For someone outside the workspace, share the [setup guide](SETUP.md). The public repository contains the installation instructions and code. It grants no access to your Cloud environment, Mac or accounts.

## Recovery and credential lifetime

- The skill fails before starting compute if setup cannot authenticate or bind a matching Mac. It never creates a replacement or opens interactive Namespace login in unattended mode. If a running Mac may belong to another operator, check the existing session first.
- The CLI and SDK share a per-process private credential file on tmpfs. The watchdog receives its own credential for shutdown. Files are removed on normal exit. A forced kill can leave private temporary files until the environment is discarded. A valid session token supports bearer refresh. When a session expires or is revoked, refresh the private vault value.
- If ChatGPT or macOS requires fresh consent, the agent should stop, report the issue and shut down its own Mac. Use a supervised session to restore access.
- Never repeat a task on a new machine just because local history is absent. Resolve any interrupted submission with the original operator first.

## Test evidence

A fresh agent used the installed skill in an isolated Linux container with its own empty home, no user token file, a runtime JSON variable and a per-task compute allowance. It discovered the existing stopped Mac, started it, used Skydive, recovered from an empty unsent draft, submitted once and verified the result against the official source after reconnecting. Shutdown was confirmed. No browser approval or human input was needed during the run. This exercised the runtime variable path. Codex Cloud Personal vault delivery must be checked in the saved environment.

A separate restricted-network test reproduced the older installer's missing-release message by denying the checksum host. With that host still blocked, a clean Linux x86_64 install and an upgrade from the previous pin both succeeded. The live test exposed an additional desktop gateway requirement. After allowing the assigned gateway and compute host in the test network, Skydive completed the task. The operator reconnected, checked the official source on screen and confirmed shutdown. These tests used an isolated Linux container. They cannot verify the policy or personal bindings in a different saved environment.

### Focus recovery and cleanup

A subsequent cold-start test used a fresh Linux home and the runtime credential. The first connection dropped the focus marker. The agent checked that the field was empty and reconnected before typing any task text. The second connection showed the selected marker. Skydive received one draft and one submission. After reconnecting, the agent verified the result against the visible official source. OCR recognized an Accessibility navigation link without flagging a permission prompt. A fresh capture removed the previous preview and the confirmed shutdown left no images in the operator state directory.

The focus check can still require a reconnect. It prevents a dropped marker from consuming a draft when the agent follows the visual check. The operator must inspect the selection before continuing. Cleanup covers files created by the skill on that operator. Older copies made manually outside its managed directory are separate.
