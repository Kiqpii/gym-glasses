# From the emulator to a real Brilliant Labs Halo

Checked against [docs.brilliant.xyz](https://docs.brilliant.xyz/halo/halo-sdk-lua/) in December 2026. Nothing here was tried on real glasses.

## What matches

| Emulator | Halo |
| --- | --- |
| Round 256 x 256 display | The same |
| Camera 640 x 480, JPEG | The same. 640 is the only resolution it supports. |
| `button.onSingle`, `onDouble`, `onLong` | `frame.button.single`, `double`, `long` |
| `display.text`, `rect`, `circle`, `line`, `clear`, any colour | The same names in `frame.display` |
| Microphone: 16 kHz, 16 bit, one channel | `frame.microphone.start{ sample_rate = 16000, bit_depth = 16 }` |

## What differs

| Subject | Emulator | Halo |
| --- | --- | --- |
| Where apps run | JavaScript in the browser | The app runs on a phone or computer, connected by Bluetooth. A small Lua program on the glasses does the drawing and reads the button. |
| Camera speed | Up to 30 pictures a second | Each picture is 16 to 80 KB and is sent over Bluetooth, so expect fewer and later ones. To get a feeling for it, switch on **As slow as real Halo glasses**, which gives 1 per second, 1 second late, and lets speech arrive 4.5 seconds late. These numbers are a guess: the docs give no speed. |
| Shot Check | Compares with the pictures of the last 3 seconds | At about 1 picture a second there may be too few to compare. Then it uses its older, fixed limit, which makes more mistakes. A camera that stays on also uses more battery. |
| Camera sizes | Other sizes and "Full quality" | Only 640 x 480 |
| Showing a picture | `display.show()` shows everything at once | Halo draws immediately and has no `show()`. Redrawing the whole display often may flicker. |
| Fonts | Smooth, every size | Two pixel fonts, only in sizes that are a multiple of 8. **As slow as real Halo glasses** shows a similar one, not the same. |
| `display.textBox`, centred text, line thickness | Built in | Not available. The adapter must work these out, or send the text as a picture. |
| Coordinates | Start at 0 | Start at 1 for pictures |
| Hold | Any length | Holding for 2 seconds puts Halo to sleep. |
| `speaker.speak` | The browser's voice | The speaker only plays sound. The phone or computer must turn text into speech first. |
| `speech.onText` | Speech recognition in the browser, mostly before the video plays, or lines you type | Halo only sends sound. The phone or computer must turn it into text, which is slower and makes mistakes, above all in noise. |
| `storage`, `timers` | In the browser | Stay on the phone or computer. The glasses have about 120 KB for files. |
| `ai.ask`, `ai.detectObjects` | In the browser | Stay on the phone or computer |
| See-through look | Light is added to the video | Depends on the light around you |

Halo also has things this API does not use yet: tap and tilt sensors, sound effects and iPhone notifications.

## How to connect it later

`api/glasses.js` only needs a "device" object with `request`, `send`, `onEvent` and `onFailure`. For Halo, write a second one next to `js/app-worker.js`, using Brilliant's JavaScript packages `brilliant-ble` and `brilliant-msg`. They connect by Bluetooth from Chrome or Edge on a computer or Android phone, not from an iPhone browser. The apps can stay as they are.
