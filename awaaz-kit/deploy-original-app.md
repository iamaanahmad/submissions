# Move the Awaaz Kit fix into the original app

The checked parser fix is public, but the original [Order Awaaz](https://awaazkit.vercel.app/order/) and [Bill Awaaz](https://awaazkit.vercel.app/bill/) still run the old parser. Amaan can move the fix into `iamaanahmad/awaaz-kit` from a local checkout with write access.

## Repository access check

On December 4, a dry-run push from the patched original-repository checkout stopped before changing GitHub. The credential lease returned this non-secret rejection:

> `no upstream credential for iamaanahmad/awaaz-kit: HTTP 409: "iamaanahmad/awaaz-kit belongs to this project's own GitHub account. Use the normal project credential so branch protection and the configured code-delivery policy still apply."`

The original repository is readable, but this project still needs its normal GitHub write credential for that repository. Do not paste a token into the patch or this guide. The steps below remain a manual fallback for Amaan until the project connection works.

## Apply and check

Run these commands in a clean checkout of [the original app repository](https://github.com/iamaanahmad/awaaz-kit). Use Node 20 or newer. The repo pins pnpm 10.13.1.

```sh
git switch main
git pull --ff-only origin main
git switch -c fix/avoid-false-spoken-item-splits
curl -fL https://raw.githubusercontent.com/iamaanahmad/submissions/submission/awaaz-kit/awaaz-kit/source-patches/avoid-false-spoken-item-splits.patch -o /tmp/awaaz-spoken-items.patch
git apply --check /tmp/awaaz-spoken-items.patch
git apply /tmp/awaaz-spoken-items.patch
corepack pnpm install --frozen-lockfile
corepack pnpm exec vitest run packages/domain-order/src/order-draft.test.ts packages/domain-billing/src/bill-draft.test.ts packages/intent-engine/src/segment.speech.test.ts
corepack pnpm typecheck
corepack pnpm build
```

The patch changes the speech splitter and adds checks for the six false lines found in one recorded Hinglish lecture. The order and bill flows both passed from the patched local build on December 2. The 20-clip speech benchmark stayed at 25.4% word error.

## Put it online

If every command passes, review the changed files. Then commit and push the branch.

```sh
git add packages/domain-order/src/order-draft.test.ts packages/domain-billing/src/bill-draft.test.ts packages/intent-engine/src/segment.speech.test.ts packages/intent-engine/src/segment.ts tests/e2e/voice-lecture.e2e.ts
git commit -m "Stop unrelated speech from creating draft items"
git push -u origin fix/avoid-false-spoken-item-splits
```

Open a pull request into `main` on the original repository. Merge it after the checks pass. Deploy that commit from the Vercel project serving `awaazkit.vercel.app`. The repo's `vercel.json` builds both apps with `pnpm build` and serves the combined `dist` folder. Check the deployment URL before using it as judge proof.

Fetch the first MUCS-Hinglish benchmark clip with `node scripts/fetch-voice-benchmark.mjs --clips 1` in the original repository. Replay `.voice-bench/clips/mucs-000.wav` through both deployed microphone flows. Compare the result with the [saved false lines](./evidence/lecture-false-lines-20261129.md). Record the order and bill outputs even if false lines return. Also run one real shop request on Amaan's phone. The saved lecture and desktop checks do not prove human shop speech or phone performance. See the [entry package](./README.md#open-entry-gates) for the remaining submission steps.
