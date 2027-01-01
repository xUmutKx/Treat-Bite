# Treat-Bite

Fast player, editor and offline studio for Glulx (Inform 7) games. The website and the Android app are the same code. English and Turkish.

- Player: landscape puts the game's own interface on the left and the text on the right, full screen, pinch zoom, floating keyboard, text menus as buttons, unlimited undo
- Editor: browse, search and replace images and text, export with or without images
- Studio: write an Inform 7 project and compile it on the device
- Add-on packs: extra places and mini-games on top of a game. `web/packs/ai-prompt.txt` is a ready prompt for writing one with any AI

| Path | What |
|---|---|
| `engine/rt.c` | C runtime, built to `web/js/rt.wasm` with `engine/build.sh` |
| `web/js/jit.js`, `vm.js` | Glulx to WebAssembly compiler, saves, undo |
| `web/js/glk.js`, `worker.js` | Glk 0.7.5, off the UI thread |
| `web/js/play.js`, `kbd.js`, `tools.js`, `addon.js` | player, keyboard, buttons, packs |
| `web/js/edit.js`, `proj.js` | game editor, project studio |
| `web/hot/` | routine addresses a known game uses, so they compile up front |
| `web/inform/` | Inform 7 10.1.2 compiler as WASM |
| `android/` | Java shell without Gradle, `android/build.sh` |

Test: `node tools/run.mjs game.ulx commands.txt`

No game files are in this repository. `android/treatbite.jks` is a fixed key so updates install over each other; anyone who can read the repository can read it.

## Third party
- Inform 7, Inform 6, inblorb: Graham Nelson and contributors, Artistic License 2.0. WASM build: npm `inform7` (zicklag), MIT or Apache-2.0
- `@bjorn3/browser_wasi_shim`: MIT or Apache-2.0
- Accelerated veneer functions follow Glulxe's `accel.c`: Andrew Plotkin, MIT

## New in 2.1

- **First-person 2.5D view** (cube button): rooms, doors, items and people are rebuilt from the map the game draws. Developer mode adds *Arrange the room*: drag things, choose how they stand, use your own pictures.
- **Save screen** with a picture of the moment, place, time and note. Loads from the home screen too.
- **Customize** a game: name, cover, note, subscriber key that is typed in when the game asks, lock and hide behind a PIN.
- **Picture names** read from the story file, so images can be searched by name.
- **Developer mode**: tap the version in Settings seven times. Editing, Projects and Files are hidden until then.
- Exports go to `Download/Treat-Bite` without asking (Android 10+).

## New in 2.2

- Huge routines are compiled in regions of a few hundred instructions, compiled code is kept between sessions, and the game runs in 10 ms slices. A command given during a repaint drops the repaint and runs at once.
- The running game is saved continuously: if Android closes the app, it reopens exactly where you were. Three rolling autosaves are listed with the saves.
- A foreground service keeps an open game alive in the background.
- Pictures are swapped only when the whole new frame is ready. Previews in the editor are decoded natively and cached.

## New in 2.3

- First-person view: furniture is recognised by name and shown as real 3D models (throne, chest, bed, wardrobe, tank, table and more) in the colours of the game's picture. Other items and people are cut out of their background.
