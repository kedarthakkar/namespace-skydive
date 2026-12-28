# Unattended Codex Cloud setup

Use a dedicated private environment for an **existing** Namespace Mac. Complete [first-time setup](README.md#first-time-setup) once to install ChatGPT, sign in and grant Skydive permissions. Stop the Mac and keep the disk. The steps below let a new Linux operator reach that same Mac without a browser login on every task.

## 1. Install once in a private setup environment

Create a private Codex Cloud environment with Node 24, npm, curl, Git, Chromium and outbound access to GitHub, npm and Namespace. On Linux, the runtime credential helper needs writable tmpfs at `/dev/shm`. Use **Scripts → Install script** in the setup editor. This block installs a pinned version for new chats, skips interactive login and never starts the Mac.

```bash
set -eu
unset NAMESPACE_SKYDIVE_TOKEN_JSON
skill="$HOME/.agents/skills/namespace-skydive"
revision=11b72ee201866deb1f43c9e4f09109330bdb6f23
if [ ! -e "$skill" ]; then
  git clone https://github.com/kedarthakkar/namespace-skydive.git "$skill"
  git -C "$skill" checkout --detach "$revision"
fi
cd "$skill"
test "$(git rev-parse HEAD)" = "$revision" && test -z "$(git status --porcelain)" || {
  echo "Existing installation differs. Use a clean private setup environment."
  exit 1
}
bash scripts/setup.sh prepare
```

Use a clean setup environment. Never include login files, operator history, screenshots or a signed-in home directory in its saved snapshot. The install script leaves any different installation untouched.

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

Use positive whole cents. The timer reserves three minutes for shutdown. The example permits 13 minutes before shutdown begins. A lower cap in a task takes precedence. Each new requested run gets a fresh allowance. This is a local watchdog, not a provider billing cap. It depends on the Cloud computer staying active. Persisted storage is billed separately even when stopped.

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
Use namespace-skydive to check the opening hours of the National Air and Space
Museum in Washington, DC on the official Smithsonian website.
```

Codex should use the saved policy, start the Mac once, submit to Skydive, reconnect to verify the answer and shut down while retaining the disk. No laptop connection is needed during the run. Only run one task at a time across all chats.

## Recovery and credential lifetime

- The skill fails before starting compute if setup cannot authenticate or bind a matching Mac. It never creates a replacement or opens interactive Namespace login in unattended mode. If a running Mac may belong to another operator, check the existing session first.
- The CLI and SDK share a per-process private credential file on tmpfs. The watchdog receives its own credential for shutdown. Files are removed on normal exit. A forced kill can leave private temporary files until the environment is discarded. A valid session token supports bearer refresh. When a session expires or is revoked, refresh the private vault value.
- If ChatGPT or macOS requires fresh consent, the agent should stop, report the issue and shut down its own Mac. Use a supervised session to restore access.
- Never repeat a task on a new machine just because local history is absent. Resolve any interrupted submission with the original operator first.

## Test evidence

A fresh agent used the installed skill in an isolated Linux container with its own empty home, no user token file, a runtime JSON variable and a per-task compute allowance. It discovered the existing stopped Mac, started it, used Skydive, recovered from an empty unsent draft, submitted once and verified the result against the official source after reconnecting. Shutdown was confirmed. No browser approval or human input was needed during the run. This exercised the runtime variable path. Codex Cloud Personal vault delivery must be checked in the saved environment.
