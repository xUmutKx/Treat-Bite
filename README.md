<p align="center"><img src="web/img/icon-512.png" width="120" alt="Treat-Bite"></p>
<h1 align="center">Treat-Bite</h1>
<p align="center">Play and edit Inform 7 / Glulx games in the browser or on Android.</p>
https://xumutkx.github.io/Treat-Bite/
## Features

- **Fast engine** – Glulx compiled to WebAssembly, runs off the main thread, autosaves as you play.
- **2.5D view** – walk through rooms in first person, tap things to act on them, answer questions, fight, and manage your inventory without leaving the view.
- **Places with character** – stone dungeons, forests, mansions, hotels, nurseries and fairgrounds each look their own.
- **Made for phones** – AMOLED black and white Material 3, full screen, floating keyboard, one-tap direction and action buttons.
- **Your saves stay in the app** – save slots with screenshots, undo, optional PIN lock.
- **Make it yours** – edit text and pictures, custom covers, add-on packs with new places and mini-games.
- **English and Turkish**

## Get it

Download the APK from the latest [Actions run](../../actions), or serve the `web/` folder with any static web server.

Game files are not included: add your own `.gblorb` or `.ulx` with **Add game**.

## Build

```sh
cd android && ./build.sh
```

## New in 2.5

- The 2.5D view shows the game's own pictures by default; the cube button switches to 3D furniture.
- New fairground quests with dreams, a creature and an ending. Mini-games play inside the scene.

## New in 2.4

- 2.5D: furniture sized and placed without overlapping, doors and stairs, neighbouring rooms, warm light and sunset skies.
- 2.5D: tap menus, yes/no dialogs, inventory, your character, and the game's own buttons.
- Hold any icon button to see what it does.
