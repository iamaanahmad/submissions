# Exact false lines from the recorded lecture transcript

On November 29, 2026, I entered the transcript from the November 27 recorded human Hinglish lecture check into both deployed transcript editors. I opened each review screen without saving an order or bill. This checks the live parsers against the recorded words. It is not a new audio-capture check.

Transcript: `libreoffice impress में एक प्रस्तुति document बनाना और बुनियादी formatting के इस spoken tutorial में आपका स्वागत है`

The recording is `dianavdavidson/MUCS-Hinglish`, test split, row 0. The [app source](https://github.com/iamaanahmad/awaaz-kit) has a fetch script. Run `node scripts/fetch-voice-benchmark.mjs --clips 1` at its root to download `.voice-bench/clips/mucs-000.wav`. Play that file through a desktop fake microphone to repeat the audio check. The clip stays outside Git because it contains a human speaker.

The lecture is about presentation software. It contains no shop item with a spoken quantity. Each row below should have been dropped.

| Line | Order Awaaz false item | Bill Awaaz false line | Quantity shown |
|---|---|---|---|
| 1 | `libreoffice impress में` | `libreoffice impress में` | `1` in both reviews, despite no spoken item quantity |
| 2 | `प्रस्तुति document बनाना` | `प्रस्तुति document बनाना` | Missing |
| 3 | `बुनियादी formatting के इस spoken tutorial में आपका स्वागत है` | `बुनियादी formatting के इस spoken tutorial में आपका स्वागत है` | Missing |

The [November 27 order audio check](./order-lecture-audio-20261127.png) and [bill audio check](./bill-lecture-audio-20261127.png) show that the same recorded clip reached both live transcript editors and produced three candidate lines in each. This November 29 text replay records their exact labels. The deployed apps still show the defect. A separate [local parser patch](../source-patches/avoid-false-spoken-item-splits.patch) returns zero candidates for this transcript, but it has not been deployed.

On November 30, I replayed the original recorded WAV through each deployed app's microphone path again. Both apps produced the transcript above. [Order Awaaz](./order-lecture-audio-replay-20261130.png) still showed three items, and [Bill Awaaz](./bill-lecture-audio-replay-20261130.png) still showed three lines. These new captures prove the live audio path and false counts. The table's exact line labels come from the separate November 29 review screens. No order or bill was saved. The local parser fix is still not deployed, so this replay does not verify the fix.
