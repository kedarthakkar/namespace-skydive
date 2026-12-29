# namespace-skydive

In your saved **namespace-skydive** Codex Cloud environment, send one line per task.

```text
$namespace-skydive Get the live NBA scores, including the quarter and time remaining.
```

You can also type `/` in the [Codex composer](https://developers.openai.com/codex/reference/slash-commands/), select **namespace-skydive**, and enter your task. **You only need the setup prompts once.**

Codex starts your private Namespace Mac, sends the request to OpenAI Skydive, reconnects to verify the result, then shuts down the Mac and keeps the disk. Your laptop can sleep while Codex Cloud stays active.

## Install

**[Get started with namespace-skydive](SETUP.md)**

You can [install the skill only](SETUP.md#install-the-skill) without a Namespace login or Mac charges.

| What you have | Next step |
| --- | --- |
| No Namespace Mac yet | [Set up your first Mac](SETUP.md#first-time-setup) and sign in privately once. |
| A configured Mac with ChatGPT and Skydive | [Save a Cloud environment](UNATTENDED.md) for one-line requests. |
| A Mac you want to check with a supervised run | [Use the existing Mac prompt](SETUP.md#existing-mac). |
| A saved environment on an older version | [Update the saved installer](UNATTENDED.md#upgrade-a-saved-environment) once. |

## Prerequisites

A new Mac needs a Namespace workspace with private macOS Devboxes and **at least 650 GiB per persistent volume**, plus a ChatGPT account with Skydive access. [Check all requirements](SETUP.md#prerequisites) before provisioning.

## Running tasks

- Each request uses your saved compute limit. You can specify a lower limit in the prompt. [Storage charges](https://namespace.so/pricing) continue while the Mac is stopped.
- Use one task at a time per Mac. If a run is interrupted, [check its status](SETUP.md#troubleshooting) before retrying.
- The disk retains the app, login and macOS permissions. If access expires, unattended mode stops so you can restore it privately.
- If the skill is missing from the menu, confirm you selected the saved environment and [check the installation](SETUP.md#troubleshooting).

[Operator instructions](SKILL.md) · [Verification](SETUP.md#verification) · [Share a clean setup with your team](UNATTENDED.md#share-a-clean-setup)
