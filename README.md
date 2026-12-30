# Glasses Gym

A phone app that simulates smart glasses at the gym. It counts your sets and times your rests.

## Using it

1. Tap **Start** on a workout. Tap **Edit** to change it, or **New workout** to make your own.
2. Use the big yellow button as if it were the button on the glasses:

| Press | What it does |
| --- | --- |
| Once | Finishes the set and starts the rest. During a rest: skips it. |
| Twice, quickly | Undoes the last action |
| Hold | Goes to the next exercise. On the last one: finishes the workout. |

When the rest ends, the app beeps, flashes and (on most Android phones) vibrates.

Good to know:

- **Keep the app open while resting.** Phones pause web apps when the screen is locked, so the alert comes when you open the app again. The countdown itself stays correct.
- **Your data is only on your phone.** Use **Backup > Export my data** now and then. Importing adds to what you have. If an item is in both, the backup's version is used. An unfinished workout is not part of the backup.
- **On iPhone, add the app to your home screen before you start using it.** The home-screen app and Safari keep separate data.

## Putting it on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the three dots, then **Add to Home screen** or **Install app**.

## Changing it

You can edit a file on GitHub with the pencil icon. After you save, wait a minute or two, then close and reopen the app while online.

| To change | Edit |
| --- | --- |
| The sample workout | `sampleWorkout` in `js/storage.js` (only seen on a phone with no saved data) |
| Words on the glasses | `js/core/screen.js` |
| Text size and colours on the glasses | `STYLES` in `js/display/phone-display.js` |
| How long a hold or double press takes | top of `js/input/gestures.js` |
| The beep and vibration | `js/alerts.js` |
| Phone colours | top of `css/style.css` |

If you add a new file, also add it to the list in `sw.js`, or it will not work offline.

## Moving to real glasses later

The app has three separate parts:

- **Workout logic:** `js/core/`. It knows nothing about screens or buttons, so it stays as it is.
- **Display:** `js/display/phone-display.js`. Replace it with a file that offers the same `show(lines)`, `flash()` and `clear()`.
- **Button:** `js/input/phone-button.js`. Replace it with a file that calls the same `onSingle`, `onDouble` and `onLong`.

They are connected in one marked place near the top of `js/app.js`.

## Tests

With [Node.js](https://nodejs.org) 22 or newer, run `npm test`. There is nothing to install.

## Also here: the Glasses Emulator

The [emulator](emulator/README.md) runs smart-glasses apps on a video, on your computer.
