# Awaaz Kit · Kiroween entry package

Awaaz Kit is a two-app starter kit for small shops. Start with the [patched Order Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/) and [patched Bill Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/). They build checked orders and cash memos from typed requests. Human shop speech and phone microphone performance remain unverified.

## Open entry gates

1. Give this project's GitHub connection write access to `iamaanahmad/awaaz-kit`. That lets the checked patch reach the original apps.
2. Record and share Amaan's replacement public demo. Show the real app and add English subtitles for Hindi or Hinglish speech.
3. Sign in to Devpost, clear its human check, and confirm entrant eligibility. That opens the Kiroween form.
4. Submit the complete entry and save its Devpost receipt. No receipt is verified yet.

**Patched build, December 2, 2026:** These public apps use the checked parser fix. The [original order](https://awaazkit.vercel.app/order/) and [original bill](https://awaazkit.vercel.app/bill/) apps still use the old parser. The desktop replay does not prove human shop speech or phone performance.

- [Project source, license, and Kiro files](https://github.com/iamaanahmad/awaaz-kit)
- [Patched app source for the public judge build](./patched-source/) (complete tracked source from local `0bc4e5d`, including the parser fix and its checks; the original repository still runs the old parser)
- [Replacement demo recording guide](./demo-recording-guide.md)
- [Judge walkthrough with labelled speech evidence](./judge-walkthrough.md)
- [Project description and Kiro write-up](./devpost-entry.md)
- [Checked speech-model feasibility probe](./voice-model-probe/README.md)
- [Tested parser follow-up patch](./source-patches/avoid-false-spoken-item-splits.patch) (drops the saved lecture's false lines in the patched build; original apps are not updated yet)
- [Steps for Amaan to move the fix into the original app](./deploy-original-app.md)
- [Bill app synthetic-audio check](./evidence/bill-synthetic-audio-20261127.png) (desktop fake microphone; no human speech)
- [Order app recorded-speech check](./evidence/order-lecture-audio-20261127.png) (human Hinglish lecture clip; three false order items)
- [Bill app recorded-speech check](./evidence/bill-lecture-audio-20261127.png) (same clip; three false bill lines)
- [Order app patched-audio check](./evidence/awaaz-order-patched-audio-20261201.png) (local build, recorded human lecture, zero items)
- [Bill app patched-audio check](./evidence/awaaz-bill-patched-audio-20261201.png) (local build, same lecture, zero lines)
- [Public patched order audio check](./evidence/public-order-lecture-20261202.png) (December 2 build, recorded human lecture, zero items)
- [Public patched bill audio check](./evidence/public-bill-lecture-20261202.png) (same build and lecture, zero lines)
- [Second public audio replay, order and bill](./evidence/second-lecture-public-replay-20261204.md) (different recorded human lecture; zero false lines in both apps)
- [Exact false lines from both live review screens](./evidence/lecture-false-lines-20261129.md) (transcript replay; not a new audio check)
- [November 30 repeat of the 20-clip speech check](./evidence/voice-benchmark-mucs-20261130.json) (25.4% word error rate, unchanged)
- [Kiroween 2026 rules](https://kiroween.devpost.com/rules)

## Apply the parser fix to the app source

The public patch reduces false item splitting when unrelated speech contains a number but no unit. It also drops long unitless phrases from candidate items. Two recorded lecture transcripts now produce zero lines in both local app flows. Six checks name every false line from the first live review. All 24 focused tests across the order, bill, and speech parser files pass. The full workspace type check passes. On December 1, both browser audio checks passed again. They fed a recorded human lecture through each patched app's fake microphone and real speech model. The captures show zero order items and zero bill lines. A second recorded lecture also produced zero lines in the public patched apps on December 4. A separate patched browser test passed a synthetic English shop order through the real model, found two items, and repeated the order offline. Chrome used a phone-sized viewport on a desktop CPU; this does not prove human shop speech or phone hardware. The patch applies to the current `main` branch of [Awaaz Kit's app source](https://github.com/iamaanahmad/awaaz-kit). It does not fix every false catalog match. The patched public apps use the fix; the original apps do not.

```sh
git switch main
curl -fL https://raw.githubusercontent.com/iamaanahmad/submissions/submission/awaaz-kit/awaaz-kit/source-patches/avoid-false-spoken-item-splits.patch -o /tmp/awaaz-spoken-items.patch
git apply --check /tmp/awaaz-spoken-items.patch
git apply /tmp/awaaz-spoken-items.patch
corepack pnpm exec vitest run packages/domain-order/src/order-draft.test.ts packages/domain-billing/src/bill-draft.test.ts packages/intent-engine/src/segment.speech.test.ts
```

Run these commands inside the Awaaz Kit app repository. Review the change before deploying it.

## Judge walkthrough

1. Open the [patched Order Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/). If its catalog is empty, select **Load demo shop**. Choose a labelled sample or type a shopping request. Review the matched items and confirm the order.
2. Open the [patched Bill Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/). If its catalog is empty, use **Reset demo** on the About page. Choose a labelled sample or type a bill request. Review the lines and total before saving the cash memo.
3. Use the two patched apps above for the current judge path. The original apps still use the old parser.
4. Inspect the [Kiro specification](https://github.com/iamaanahmad/awaaz-kit/tree/main/.kiro/specs/awaaz-kit), [steering and hooks](https://github.com/iamaanahmad/awaaz-kit/tree/main/.kiro), and [development journal](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/kiro-journal.md) to see how the two apps were built and checked.

The typed flows work in the live apps. November 27 desktop checks fed one synthetic English clip through each live app's microphone path. Order Awaaz transcribed it and found two items. Bill Awaaz transcribed it and found two lines. A separate live-browser check played one recorded human Hinglish lecture clip through Order Awaaz's microphone path. It produced a transcript, but the order parser also found three items in the unrelated lecture. Bill Awaaz also transcribed the same clip and found three false bill lines. These are false matches, not valid shop requests. Real human shop speech, Hindi or Hinglish shop accuracy, and phone performance remain unverified.

## What the speech checks prove

| Input and device | Order Awaaz | Bill Awaaz | Limit |
|---|---|---|---|
| Typed shop requests in the live apps | Checked order flow works | Checked bill flow works | Typing does not prove voice capture. |
| One synthetic English clip through a desktop fake microphone | Exact transcript; two items found | Exact transcript; two lines found | Synthetic speech does not prove a human shop request. |
| One recorded human Hinglish lecture clip through a desktop fake microphone | Transcript produced; three false items | Transcript produced; three false lines | The lecture was unrelated to shopping. Neither draft was saved. |
| The same recorded lecture through the patched local apps on December 1 | Transcript produced; zero order items | Transcript produced; zero bill lines | Desktop fake microphone and phone-sized viewport; the live apps still use the old parser. |
| The same recorded lecture through the public patched build on December 2 | Transcript produced; zero order items | Transcript produced; zero bill lines | Desktop fake microphone and phone-sized viewport; the original live apps still use the old parser. |
| A different recorded lecture through the public patched build on December 4 | Transcript produced; zero order items | Transcript produced; zero bill lines | Desktop fake microphone; this does not test human shop speech or phone hardware. |

The [November 25 model benchmark](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/model-benchmark.md) and [November 30 repeat](./evidence/voice-benchmark-mucs-20261130.json) each measured **25.4% word error rate** on the same 20 Hindi-English lecture clips. All 20 transcripts and per-clip scores matched. The parser patch does not change speech recognition. This benchmark does not measure shop-request accuracy. December 2 and 4 browser checks showed zero draft lines in both public patched apps for two different recorded lecture clips. The original live apps still need the patch.

This folder is the entry-copy package. The application source lives in the linked Awaaz Kit repository.
