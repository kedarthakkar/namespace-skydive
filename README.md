# namespace-skydive

**Give Skydive its own computer in the cloud.**

`namespace-skydive` is a Codex skill for computer use on a private Mac hosted by Namespace. Give Codex Cloud a task, and [OpenAI Skydive](https://openai.com/index/meet-skydive/) takes control of that Mac to carry it out. You can keep working on your own computer or close your laptop.

Ask Skydive to book the next Saturday appointment with your usual stylist, reserve a patio table for four before a show, or reschedule a delivery around the meetings on your calendar.

## How it works

Codex starts the Mac and gives Skydive your task. It disconnects while Skydive works, then reconnects to check the result on screen. Codex reports what it verified and shuts down the Mac. The persistent disk keeps ChatGPT installed and preserves sign-in and permissions between runs.

## Try it

After [one-time setup](SETUP.md), select your saved **namespace-skydive** environment in Codex Cloud and send one line.

```text
Use namespace-skydive to find a patio table for four in SoHo on Resy this Friday between 6 and 8 pm. Show me the available times and cancellation terms. Stop before booking.
```

You can send the request as plain text even when the slash menu shows no match. If the skill appears in the [Codex skill picker](https://developers.openai.com/codex/reference/slash-commands/), you can also use `$namespace-skydive` or select it from the `/` menu.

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
- Keep Codex Cloud active during the run. If a login expires or permissions change, unattended mode stops so you can restore access privately.
- If the skill is missing from the menu, confirm you selected the saved environment and [check the installation](SETUP.md#troubleshooting).

[Operator instructions](SKILL.md) · [Verification](SETUP.md#verification) · [Share a clean setup with your team](UNATTENDED.md#share-a-clean-setup)
