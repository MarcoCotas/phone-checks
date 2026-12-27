# Phone checks

These scripts walk through [marcocotas.com](https://marcocotas.com) the way a visitor does, in simulated iPhones, iPads and Android phones, and fail when something is wrong.

On each device they read the page down to the end, open a film and a poster, swipe, run the support demo for its three customers, type in a box with the keyboard open, and turn the phone. At every stop they measure what a person would notice: text that is cut or hidden, anything wider than the screen, letters that are too small, buttons too small for a finger. They also keep a picture of the whole screen, with the browser's own bars.

- `phones/walk.mjs`: the walk, the same for every device
- `phones/iphone.mjs`: Safari in Apple's simulator, driven by `safaridriver`
- `phones/android.mjs`: Chrome in the Android emulator, driven by Playwright
- `medir.js`: the measuring, which runs inside the page

To run it, open the Actions tab and start "Phones". A simulator uses Apple's real Safari, but it is still not a phone in the hand: it says nothing about speed or battery. On iPhones and iPads the buttons are pressed by script; tapping and swiping with a finger are checked on Android.

I decide what has to be true on the page. AI coding agents write the code.
