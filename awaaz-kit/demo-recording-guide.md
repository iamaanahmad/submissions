# Awaaz Kit · replacement demo guide

Record this on the device that runs the app. Keep the public YouTube video under three minutes. Use your natural voice and record the app itself. The [Kiroween rules](https://kiroween.devpost.com/rules) require a working-device demo and a public YouTube link.

Narrate the walkthrough in English. If you speak a Hindi or Hinglish shop request, add accurate English subtitles for the request, transcript, review, and result. The rules require an English translation for non-English video material. Keep the original speech audible so judges can assess the capture.

## Suggested sequence

1. **0:00–0:15 · Set the problem.** Small shops need a fast way to turn a shopping request into an order or cash memo. Show both patched app links.
2. **0:15–1:15 · Order Awaaz.** Open [the patched order app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/order/). Load the labelled demo shop if the catalog is empty. Try saying `do kilo chini aur teen kilo aloo` into the app's microphone. Show the transcript, correct any mistakes, review the two generic items, and confirm. If speech fails, show the failure and type the same request. Say clearly that the completed order used typing. Keep branded catalog items out of the recording.
3. **1:15–2:05 · Bill Awaaz.** Open [the patched bill app](https://awaaz-kit-patched-20261202.sandy-root-2090.chatgpt.site/bill/). Try saying `तीन किलो आलू और दो किलो प्याज और एक किलो टमाटर` into its microphone. Show the transcript and any corrections, then review the lines and total before saving. If speech fails, show the failure and type the request or choose its labelled sample. Say clearly which path saved the bill. Speak the amount shown by the app; do not rely on a scripted total.
4. **2:05–2:40 · Show reuse and Kiro.** Show the [two app folders](https://github.com/iamaanahmad/awaaz-kit/tree/main/apps), the [shared packages](https://github.com/iamaanahmad/awaaz-kit/tree/main/packages), and the [Kiro spec](https://github.com/iamaanahmad/awaaz-kit/tree/main/.kiro/specs/awaaz-kit). Explain one Kiro check that changed the build, such as the guard that blocks deleting a finalized bill item.

## English captions for the spoken requests

Use these translations only if you say the suggested words. Match every caption to the speech and result in the final recording.

| App | Suggested spoken request | English caption |
|---|---|---|
| Order Awaaz | `do kilo chini aur teen kilo aloo` | `Two kilograms of sugar and three kilograms of potatoes.` |
| Bill Awaaz | `तीन किलो आलू और दो किलो प्याज और एक किलो टमाटर` | `Three kilograms of potatoes, two kilograms of onions, and one kilogram of tomatoes.` |

Caption the actual transcript, any corrections, and the final order or bill separately. Read the saved items and amount from the screen; do not subtitle a result that the app did not produce.

## Voice proof boundary

The typed flows have been checked in the live apps. The patched build passed desktop replays of two unrelated human lectures with no false order or bill lines. A synthetic English request produced two order items and two bill lines. These checks have not proved a human shop request on a phone. Record the patched app URL on screen so judges can find the same build. A model download alone does not prove spoken capture. Show the real microphone input, resulting transcript, and review step without hiding a failed attempt. Only describe voice behavior that the recording proves. If speech fails on the recording device, label the typed fallback and state that voice remains unverified.

Before sharing the video, check that it plays while signed out, stays under three minutes, shows both apps, includes accurate English translation, and matches the public [entry copy](./devpost-entry.md). The [official rules](https://kiroween.devpost.com/rules) bar third-party trademarks and copyrighted music in the video without permission. Keep branded items and music out of the recording. Do not reuse the deleted video link.

After the video is public, open the [Kiroween entry manager](https://devpost.com/submit-to/31667-kiroween-2026/manage/submissions) while signed in. Submit before December 4 at 22:00 UTC and save the Devpost receipt.
