# Awaaz Kit judge walkthrough

The two original apps turn a shop request into a reviewed order or cash memo. Start with the checked typed path. The [public patched order app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/) and [bill app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/) include the December 2 speech parser fix. See the [entry package](./README.md#open-entry-gates) for the current submission gates.

1. Open [the patched Order Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/). Load the demo shop if the catalog is empty. Choose a labelled sample, inspect its products and quantities, then confirm.
2. Open [the patched Bill Awaaz](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/). Use **Reset demo** on the About page if the catalog is empty. Choose a labelled sample, inspect its lines and total, then save the cash memo.
3. Inspect the [two app folders](https://github.com/iamaanahmad/awaaz-kit/tree/main/apps), [shared packages](https://github.com/iamaanahmad/awaaz-kit/tree/main/packages), and [Kiro spec](https://github.com/iamaanahmad/awaaz-kit/tree/main/.kiro/specs/awaaz-kit). The [reuse proof](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/reuse-proof.md) traces their shared imports.

## What the recorded speech checks show

| Evidence | Observed result | Limit |
|---|---|---|
| [Bill app, synthetic English audio](./evidence/bill-synthetic-audio-20261127.png) | The deployed desktop microphone path transcribed the clip and found two lines. | Synthetic audio does not prove human shop speech. |
| [Original order app, human Hinglish lecture replay](./evidence/order-lecture-audio-replay-20261130.png) | The original app transcribed the clip but drafted three false order items. | The lecture is not a shop request. Nothing was confirmed. |
| [Original bill app, same lecture replay](./evidence/bill-lecture-audio-replay-20261130.png) | The original app transcribed the clip but drafted three false bill lines. | Nothing was saved. This does not prove shop accuracy. |
| [Local patched order app, lecture audio](./evidence/awaaz-order-patched-audio-20261201.png) | The local patched app transcribed the same human clip and found zero items. | Desktop fake microphone; the original app still runs the old parser. |
| [Local patched bill app, lecture audio](./evidence/awaaz-bill-patched-audio-20261201.png) | The local patched app transcribed the same human clip and found zero lines. | Desktop fake microphone; the original app still runs the old parser. |
| [Public patched order and bill apps](./evidence/public-order-lecture-20261202.png) | Both public apps transcribed the recorded human lecture and produced zero draft lines. [Bill proof](./evidence/public-bill-lecture-20261202.png). | Desktop fake microphone; the original apps still run the old parser. |
| [Second public lecture replay](./evidence/second-lecture-public-replay-20261204.md) | Both public apps transcribed a different recorded human lecture. [Order](./evidence/second-lecture-public-order-20261204.png) found zero items; [bill](./evidence/second-lecture-public-bill-20261204.png) found zero lines. | Desktop fake microphone; neither lecture is a shop request. |
| [Patched order app, synthetic English shop audio](./evidence/spoken-order-synthetic-20261203.png) | The browser test transcribed the clip, found two order items, and repeated the same order offline. | Synthetic audio and a desktop fake microphone do not prove human shop speech or phone hardware. |

The [exact six false lines](./evidence/lecture-false-lines-20261129.md) came from a separate review of the recorded transcript. The [parser patch](./source-patches/avoid-false-spoken-item-splits.patch) rejects them in tests and in both patched browser audio checks. The original apps still show the defect. The public patched apps produced zero lines on two different recorded lectures. The [November 30 repeat](./evidence/voice-benchmark-mucs-20261130.json) scored 25.4% word error rate on the same 20 Hindi-English lecture clips, unchanged from the prior 25.4%. It did not test phone capture or real shop requests. Real human shop speech and phone performance remain unverified.
