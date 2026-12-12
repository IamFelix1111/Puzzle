# Puzzle

A maze whose walls keep moving. An Electron app that also runs in a browser.

## Overview

- No frameworks, no build step: plain JavaScript and Canvas.
- A 20 × 20 maze generated with randomized Kruskal's algorithm (union–find).
- Every second 10 wall segments slide or rotate to new positions. The maze
  stays a perfect maze — every cell reachable, exactly one path between any
  two — but the path you were about to take may be gone.
- You are a black dot starting at the top-left corner. Walls cannot be
  crossed, and they move while you think — but never in the 5 × 5 block of
  cells around you. Each move is a short glide; hold a key and the glides
  join into one continuous slide.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Move up |
| `S` / `↓` | Move down |
| `A` / `←` | Move left |
| `D` / `→` | Move right |
| `Regenerate` (application menu) | New maze; the dot returns to the start |

## Getting started

Requires Node.js and npm.

```sh
npm install
npm start
```

## Run in a browser

The renderer is plain HTML and Canvas and works without Electron: open
`src/index.html` in a browser. There is no `Regenerate` menu there — reload the
page for a new maze.

The same build is online at <https://iamfelix1111.github.io/Puzzle/> and at
<https://swapping-puzzle.netlify.app/>. `src/manifest.webmanifest` makes it
installable as a progressive web app: in a browser that can install web apps
(Chrome, Edge, …), open the game and choose *Install* or *Add to Home screen*.
There is no service worker, so the game still needs the network to load.

`.github/workflows/deploy-pages.yml` publishes this web build to GitHub Pages
on every push to `master`, and `netlify.toml` does the same for Netlify
builds. Both copy `src/` and `config.js` into a single `site/` directory
(rewriting the `../config.js` reference in `index.html`) and publish that.
Pages must be enabled once under *Settings → Pages → Source: GitHub Actions*.

## Project layout

```
main.js      Electron main process: window and Regenerate menu
preload.js   Exposes the Regenerate action to the page via contextBridge
config.js    All settings, shared by the main process and the page
src/         The page: maze.js (generation and wall swaps), render.js,
             anim.js (wall animation), player.js (the dot), index.js (wiring);
             icon.svg is the app icon, icon.png a raster copy of it
```

`icon.svg` is the favicon of the page (with `icon.png` as a fallback for
browsers without SVG favicon support) and, as the PNG, the Electron window
icon, since Electron's `nativeImage` cannot load SVG. `icon-192.png`,
`icon-512.png` and `icon-maskable-512.png` are raster copies of the same
drawing for the web app manifest, `manifest.webmanifest`.

## Configuration

Everything is tuned in `config.js`.

| Option | Default | Description |
| --- | --- | --- |
| `puzzle.width`, `puzzle.height` | `20`, `20` | Maze size in cells |
| `puzzle.swap.count` | `10` | Wall segments moved per swap |
| `puzzle.swap.interval` | `1000` | Milliseconds between swaps (`0` stops swapping) |
| `puzzle.swap.animation.duration` | `500` | Swap animation length in ms (`0` swaps instantly) |
| `player.start` | `0` | Start cell, `row * width + col` |
| `player.color` | `'black'` | Dot color |
| `player.radius` | `0.25` | Dot radius, as a fraction of the cell size |
| `player.moveDuration` | `100` | Glide time of one move in ms (`0` moves instantly); while a key is held, the interval between two moves instead |
| `player.protectRadius` | `2` | Cells whose row and column are both within this distance of the dot never take part in a swap |
| `render.backgroundColor` | `'white'` | Background color |
| `render.lineColor` | `'black'` | Wall color |
| `render.lineWidth` | `2` | Wall thickness in px |

The Electron window is configured by the `module.exports` object at the top of
`config.js`: `browser` is passed to `BrowserWindow` (630 × 630 by default,
resizable — the maze scales to fit) and `openDevTools` opens DevTools on start.

## License

Licensed under the [GNU LGPL v3.0](LICENSE).
