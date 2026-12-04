# Issue Proof owner setup

Issue Proof needs an Atlassian account owner before it can run in live Jira. The public source and local tests do not create an app installation or a judge link.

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
forge deploy
forge install
```

The CLI prompts for the token. `forge register` assigns a new app ID and owner. Atlassian [warns that registering an already registered app again creates another app ID](https://developer.atlassian.com/platform/forge/cli-reference/register/). Save the registered `manifest.yml` change without saving the token. Then open a Jira Cloud issue and run the panel against real owner, subtask, and blocking-link states.

The current proof stops at local simulated Jira replies. A live installation, judge access, public demo, and Devpost receipt are still required for Codegeist.
