# Kiroween 2026 entry copy

Category: Skeleton Crew

## Project description

Awaaz Kit helps small shops turn a customer's shopping request into a checked order or cash memo. The starter kit powers two separate web apps from one shared engine. Order Awaaz builds orders. Bill Awaaz builds cash memos with exact totals. The checked judge path uses typed requests. Human shop speech and phone microphone performance remain unverified.

Both apps accept typed Hindi, Hinglish, and English requests. Labelled sample phrases let judges try the flow without a microphone. The app turns a request into editable lines, flags unclear products or quantities, and waits for explicit confirmation before saving anything. It stores work on the device first. Optional Appwrite sync starts only after the user opts in and signs in.

The shared packages handle language normalization, intent extraction, catalog matching, review gates, local storage, and sync. The two apps live in `apps/order-awaaz` and `apps/bill-awaaz`. A small appointment adapter in `examples/appointment-workflow` shows how a third workflow can reuse the engine without changing its packages. It is an example, not a third submitted app.

The [original app repository](https://github.com/iamaanahmad/awaaz-kit) has the two app folders, shared engine, license, and Kiro files. It does not yet contain the December 2 parser fix. The [public patched source](https://github.com/iamaanahmad/submissions/tree/submission/awaaz-kit/awaaz-kit/patched-source) contains the checked parser fix, both app folders, the root `.kiro` files, and the license. The [public patch](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/source-patches/avoid-false-spoken-item-splits.patch) shows the focused change. The [deployment steps](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/deploy-original-app.md) explain how to apply it to the original repository.

## Judge path

1. Open the [patched Order Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/). If the catalog is empty, select **Load demo shop**. Choose a labelled sample. Review the matched products and quantities before confirming the order.
2. Open the [patched Bill Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/). If the catalog is empty, use **Reset demo** on its About page. Choose a labelled sample or type `तीन किलो आलू और दो किलो प्याज और एक किलो टमाटर`. Review the lines and the total shown by the app before saving the cash memo.
3. Compare the two app folders in the [public source](https://github.com/iamaanahmad/awaaz-kit/tree/main/apps). The [reuse proof](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/reuse-proof.md) traces their shared engine imports.
   The [judge walkthrough](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/judge-walkthrough.md) labels the desktop speech evidence and its limits.
4. Watch the replacement public demo once Amaan records and publishes it. Confirm its link before adding it to the entry. Open the [Kiroween entry manager](https://devpost.com/submit-to/31667-kiroween-2026/manage/submissions) while signed in. Complete the form before December 4 at 22:00 UTC.

## What the voice checks show

The live apps transcribed one [synthetic English clip](https://raw.githubusercontent.com/iamaanahmad/submissions/5c024e7/awaaz-kit/evidence/bill-synthetic-audio-20261127.png) on desktop. A separate [human Hinglish lecture clip](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/lecture-false-lines-20261129.md) produced three false draft lines in each live app. Neither draft was saved. The lecture was not a shop request.

The [parser patch](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/source-patches/avoid-false-spoken-item-splits.patch) removed those six lines in local tests. Patched desktop audio checks produced [zero order items](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/awaaz-order-patched-audio-20261201.png) and [zero bill lines](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/awaaz-bill-patched-audio-20261201.png). Separate patched browser tests transcribed a synthetic English shop request into [two order items](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/spoken-order-synthetic-20261203.png) and [two bill lines](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/source-patches/voice-bill-offline.e2e.patch). Both repeated offline without another model download. On December 4, the bill check also saved a receipt offline and found it after reload. This remains synthetic speech evidence. The [public patched order app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/) and [bill app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/) produced zero draft lines from a recorded human lecture on December 2. A [different recorded human lecture](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/second-lecture-public-replay-20261204.md) produced zero order items and zero bill lines on December 4. Both public checks used a desktop fake microphone. The original apps still run the old parser. The [20-clip speech benchmark](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/evidence/voice-benchmark-mucs-20261130.json) stayed at 25.4% word error rate. Human shop speech and phone performance remain unverified. The [judge walkthrough](https://github.com/iamaanahmad/submissions/blob/submission/awaaz-kit/awaaz-kit/judge-walkthrough.md) shows each test and its limits.

## How Kiro was used

The build follows one requirements-first Kiro spec in `.kiro/specs/awaaz-kit`. Its numbered requirements became a design, task list, and property tests. This made safety rules testable. For example, an unresolved product or quantity blocks confirmation, and storage accepts only a confirmed action.

Kiro steering files in `.kiro/steering` define the two-app scope, package boundaries, privacy rules, and test conventions. Hooks in `.kiro/hooks` run focused checks for billing, the shared engine, and storage or sync work. The repo keeps the spec, steering, hooks, and a factual development journal in `docs/kiro-journal.md` so judges can inspect how the workflow shaped the code.

The [requirements](https://github.com/iamaanahmad/awaaz-kit/blob/main/.kiro/specs/awaaz-kit/requirements.md) set the review and storage rules. The [design](https://github.com/iamaanahmad/awaaz-kit/blob/main/.kiro/specs/awaaz-kit/design.md) turns them into two workflows. The [task list](https://github.com/iamaanahmad/awaaz-kit/blob/main/.kiro/specs/awaaz-kit/tasks.md) ties implementation work back to those numbered rules. The [journal](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/kiro-journal.md) records where those checks changed the build.

Property-based tests found a real storage bug: a finalized bill item could be deleted. The fix added database delete guards. The exact counterexample and fix are recorded in `docs/kiro-journal.md`. The model benchmark measures lecture clips, not the Awaaz Kit voice flow on a phone. It does not prove working shop speech.

## Links and final checks

- Checked apps with the December 2 speech fix: https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/ and https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/
- Original apps, which still use the old parser: https://awaazkit.vercel.app/order/ and https://awaazkit.vercel.app/bill/
- Public source: https://github.com/iamaanahmad/awaaz-kit
- Public YouTube video: pending Amaan's replacement recording and link check.
- Video language: add accurate English subtitles for each Hindi or Hinglish request and result. The official rules require English translation of non-English material.
- Devpost receipt: none verified. Record the platform URL and submission time after entry.
- Confirm the entrant's sponsor and judge ties before submission.

The [official rules](https://kiroween.devpost.com/rules) close submissions December 4, 2026, at 2:00 pm Pacific Time. They require a public YouTube demo, working app links, public licensed GitHub source, a root `.kiro` folder, two app folders for Skeleton Crew, and this Kiro write-up. The video must match the working app.
