# Issue Proof owner setup

Issue Proof needs an Atlassian account owner before it can run in live Jira. The public source and local tests do not create an app installation or a judge link.

## Five-minute owner handoff

1. Open [Atlassian API tokens](https://id.atlassian.com/manage-profile/security/api-tokens) while signed in as the account that will own Issue Proof.
2. Select **Create API token with scopes**, choose **Forge** as the app, and keep Atlassian's recommended Forge scopes. Name the token `issue-proof-forge` and choose an expiry you can manage. A narrower scope set has not been tested here.
3. Add that account's email as `FORGE_EMAIL` and the new token as `FORGE_API_TOKEN` in this project's secure connection or secret fields. Do not paste the token into chat, GitHub, or the entry package.
4. Tell the agent when both fields are available. The agent can then register Issue Proof, run Forge lint, and test it in live Jira.

The email must match the token's Atlassian account. The owner token uses **Forge** scopes; the app's `read:jira-work` permission is a separate Jira scope. The [Forge setup guide](https://developer.atlassian.com/platform/forge/getting-started/) documents the token choice and environment variable names. These steps prepare access only; they do not create a judge link or contest receipt.

## Create the owner token

1. Sign in as the app owner at [Atlassian API tokens](https://id.atlassian.com/manage-profile/security/api-tokens).
2. Select **Create API token with scopes** and select **Forge** as the app. Atlassian's [current Forge setup guide](https://developer.atlassian.com/platform/forge/getting-started/) recommends this path. Choose its recommended Forge scopes, or review the narrower Forge choices in the account UI before creating the token.
3. Use that account's email and token with the Forge CLI. Keep the token outside this repository and never paste it into an issue, pull request, or demo.

The owner token lets the CLI create, deploy, and install Forge apps. It is separate from Issue Proof's `read:jira-work` app scope in `manifest.yml`. That app scope limits what the installed panel may request from Jira; it does not replace owner login. Atlassian [documents the two scope types separately](https://developer.atlassian.com/platform/forge/manifest-reference/permissions/).

No owner token is available in this project environment. We have not tested whether a custom subset of Forge token scopes supports registration, deployment, and installation. The exact narrowest accepted subset remains unverified. Do not treat the Jira app's `read:jira-work` scope as the required owner-token selection.

## Register and verify

Use Node.js 22.23.4 or newer in the supported 22.x line. From `issue-proof/`, run:

```sh
forge login
forge whoami
forge register
forge lint
forge deploy -e production
forge install -e production
```

The CLI prompts for the token. `forge register` assigns a new app ID and owner. Atlassian [warns that registering an already registered app again creates another app ID](https://developer.atlassian.com/platform/forge/cli-reference/register/). Save the registered `manifest.yml` change without saving the token.

Install on a Jira site you administer, then run the [judge scenario](judge-scenario.md) against real owner, subtask, and blocking-link states. If you do not have a Jira development site, Atlassian's [Forge setup guide](https://developer.atlassian.com/platform/forge/getting-started/) supports `forge install --demo-site` and offers to provision a seeded demo site. The demo site is for live testing; it is not the public judge installation link.

## Make the judge installation link

The owner's CLI installation only covers that owner's site. Codegeist also requires a link that lets judges install the working app in their test site.

1. Confirm the live Jira scenario passes on the production deployment. Do not share a link based only on the local simulated walkthrough.
2. Open the app in the [Atlassian developer console](https://developer.atlassian.com/console/myapps/) and select **Distribution**.
3. Under **Distribution controls**, select **Edit**, choose **Sharing**, and save the app details. **Sharing within organization** can exclude external judges.
4. Select **Jira** as the Atlassian app for installation. Copy the generated installation link.
5. Open that link in a separate eligible Jira site admin session. Confirm it offers the production app and the expected Jira permission. Save the link for the Devpost form.

Atlassian's [sharing guide](https://developer.atlassian.com/platform/forge/distribute-your-apps/#start-sharing-your-app) requires a production deploy before sharing. A site's admin must install the app. If the link or outside-site installation fails, record the exact error and do not claim judge access.

The current proof stops at local simulated Jira replies. A live installation, judge access, public demo, and Devpost receipt are still required for Codegeist.
