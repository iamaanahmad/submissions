# Issue Proof: Codegeist 2026 entry text

**Status:** Prepared copy. This is not a contest submission. The live Jira installation and demo still need proof.

## Category

Apps for Software Teams.

## Short description

Issue Proof is a Jira issue panel that checks whether a team can safely hand work to its next owner.

## Project description

A Jira issue can look finished while its owner is inactive, a blocking issue has reopened, or its acceptance results are missing. Issue Proof reads the current issue and its related work before it shows a handoff result. It checks the assigned owner, target date, written acceptance results, status, subtasks, and blocking links. It then shows the first action the team must take.

The panel shows a handoff summary only when every check passes. A failed Jira request, incomplete reply, stale check, reopened blocker, or inactive owner removes that passing state. Issue Proof reads Jira data and does not change issues or approve a release.

The public source includes a local walkthrough with simulated Jira replies. It shows ready, unfinished, reopened-blocker, and inactive-owner cases. That walkthrough proves the local logic; it does not prove a live Forge installation.

## Technology and source

Issue Proof is an Atlassian Forge Jira issue panel. It uses the current viewer's Jira permissions and the `read:jira-work` scope. It has no external API or paid service. The source and local judge walkthrough are in this directory. Run `npm ci`, `npm run check`, and `npm run demo:local` with a supported Node.js version.

## Judge installation and demo

The app owner must register, deploy, and install Issue Proof on a Jira Cloud site. The public judge installation link must then be added to the Devpost entry. The [owner setup guide](owner-setup.md) lists the required steps.

After installation, a judge can open a Jira issue, select the Issue Proof panel, and select **Check again**. Completing the owner, deadline, acceptance, and blocker evidence should produce a current handoff summary. Reopening a blocking issue or making the assigned owner inactive should block handoff on a new check.

The [judge scenario](judge-scenario.md) gives the exact sample issue and checks for this live flow after installation.

The required video must show this flow in the live app and be public on YouTube. Keep it under five minutes. Judges need not watch beyond that point. The local walkthrough is not a substitute for that video.

## Entry gates

- Forge registration and a live Jira installation are unverified.
- A public judge installation link and a live-app video under five minutes on YouTube are missing.
- Entrant facts and Devpost sign-in are unverified.
- No Codegeist submission receipt exists.

Check the [official Codegeist rules](https://codegeist2026.devpost.com/rules) before submitting. The published deadline is December 22, 2026 at noon Pacific time.

The December 7 rules check confirms the Software Teams category and Forge with Jira as the entry path. Amaan is 22, and India is not among the listed exclusions. Sponsor, judge, and household ties remain unverified. Prize eligibility is not yet confirmed.
