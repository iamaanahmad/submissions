# Awaaz Kit judge walkthrough

The two live apps turn a shop request into a reviewed order or cash memo. Start with the checked typed path. The founder's replacement voice demo is still pending.

1. Open [Order Awaaz](https://awaazkit.vercel.app/order/). Load the demo shop if the catalog is empty. Choose a labelled sample, inspect its products and quantities, then confirm.
2. Open [Bill Awaaz](https://awaazkit.vercel.app/bill/). Use **Reset demo** on the About page if the catalog is empty. Choose a labelled sample, inspect its lines and total, then save the cash memo.
3. Inspect the [two app folders](https://github.com/iamaanahmad/awaaz-kit/tree/main/apps), [shared packages](https://github.com/iamaanahmad/awaaz-kit/tree/main/packages), and [Kiro spec](https://github.com/iamaanahmad/awaaz-kit/tree/main/.kiro/specs/awaaz-kit). The [reuse proof](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/reuse-proof.md) traces their shared imports.

## What the recorded speech checks show

| Evidence | Observed result | Limit |
|---|---|---|
| [Bill app, synthetic English audio](./evidence/bill-synthetic-audio-20261127.png) | The deployed desktop microphone path transcribed the clip and found two lines. | Synthetic audio does not prove human shop speech. |
| [Order app, human Hinglish lecture](./evidence/order-lecture-audio-20261127.png) | The app transcribed the clip but drafted three false order items. | The lecture is not a shop request. Nothing was confirmed. |
| [Bill app, same human lecture](./evidence/bill-lecture-audio-20261127.png) | The app transcribed the clip but drafted three false bill lines. | Nothing was saved. This does not prove shop accuracy. |

The separate [model benchmark](https://github.com/iamaanahmad/awaaz-kit/blob/main/docs/model-benchmark.md) measured 25.4% word error rate on 20 Hindi-English lecture clips. It did not test phone capture or real shop requests. Real human shop speech and phone performance remain unverified. The founder will record a replacement demo with his natural voice and label any typed fallback.
