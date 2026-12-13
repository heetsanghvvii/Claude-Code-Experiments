# PadSeek

Menu bar app: PS5 DualSense controls video seeking on macOS.

Starts OFF. Light bar: grey = off, blue = media, green = mouse.

| Input | Action |
|---|---|
| Options + Create | Turn on / off |
| Options | Switch Media / Mouse mode |
| L1 / R1 | Volume down / up (hold to repeat). On a TV or monitor whose volume macOS can't change, Media mode changes the player's volume instead |
| Touchpad | Slide to move the cursor, press to click (hold to drag) |
| Triangle | Leave fullscreen (Esc), otherwise go back a page (Cmd+[). If the whole window is fullscreen, press twice to go back |
| Hold R1 + R2, left stick left / right | Switch app (let go to pick) |
| Hold R1 + R2, left stick up / down | Switch window of the current app |
| **Media** D-pad left / right | Seek back / forward (Arrow keys, hold to repeat) |
| **Media** D-pad up / down | Volume (Up / Down arrow) |
| **Media** X | Play / pause (Space) |
| **Media** Circle | Fullscreen (F) |
| **Mouse** Left stick | Move cursor |
| **Mouse** Right stick | Scroll |
| **Mouse** X | Left click (hold to drag) |
| **Mouse** Square | Right click |

## Use a phone as the remote
Menu bar > "Use your phone as a remote…", then scan the code with the phone's camera (same Wi-Fi as the Mac). Nothing to install, and no controller needed. It stays off until you turn it on.

| On the phone | Action |
|---|---|
| Slide / tap | Move the cursor / click |
| Two fingers / two-finger tap | Scroll / right click |
| Tap, then hold and slide | Drag |
| Buttons | Skip, play / pause, back, switch app, volume, fullscreen |
| Keyboard button | Type on the Mac |

The code contains a secret key; anyone who has it and is on the same Wi-Fi can control the Mac. "Forget all phones" makes a new one. The key is never sent over the network, but the commands themselves (including typed text) are not encrypted, so use it on a Wi-Fi you trust and don't type passwords with it.

## Install
1. Download the `PadSeek` artifact from the latest "Build PadSeek (macOS)" GitHub Actions run, unzip it (twice), drag `PadSeek.app` to Applications.
2. First launch: right click > Open (app is not notarized).
3. Allow PadSeek in System Settings > Privacy & Security > Accessibility. Relaunch.
4. Pair the controller: hold PS + Create until light flashes, then pick it in Bluetooth settings.
