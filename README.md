# The Lightkeeper

[Play on GitHub Pages](https://markjrogers92.github.io/the-lightkeeper/) · [Developer handoff](docs/HANDOFF.md) · [Third-party notices](public/credits.txt)

![Harrow Light under the aurora on the second watch](docs/harrow-light.jpg)

Two nights at a lighthouse in the North Atlantic, October 1912. Wind the mechanism, light the beacon and answer a steamer’s call. On your second watch, listen for a bell in the fog.

Choose either night on the title screen. Signing the register at the end of Night One saves the passage you chose in this browser. Night Two uses the east passage if there is no signed entry. Progress within a watch lasts until you leave it.

## Controls

| Input | Action |
| --- | --- |
| WASD, Shift | Walk, hurry |
| Mouse or arrows | Look around or steer the beam |
| E or Space | Interact, hold when prompted |
| Q or right click | Raise or lower the spyglass |
| 1 and 2 | Send short and long flashes |
| J and P | Open notes or pause |

On a touch screen, use the left pad to walk, drag to look and tap or hold the prompts. Settings include mouse capture, reduced camera movement, lightning, objective markers, sound and graphics quality.

## Run locally

Use Node.js 24 with npm. The repository contains the game source, its compiled Afterglow runtime and the playable model files. No separate engine checkout or Blender installation is needed to run the game.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Modern desktop Chrome is a good starting point. To test WebGL 2 explicitly, add `?webgl&quality=medium` to the game URL.

## Test and build

```sh
npm test
npm run build
npm run preview
```

For a browser check, stop the preview server and run the following commands. The check starts its own preview at the Pages subpath, loads all 12 models, starts both watches and opens the second register.

```sh
npx playwright install chromium
npm run smoke
```

If Chrome is already installed, `CHROME_CHANNEL=chrome npm run smoke` uses it instead. You can also pass a deployed URL, e.g. `npm run smoke -- https://markjrogers92.github.io/the-lightkeeper/`.

## Publishing

[GitHub Actions](https://github.com/MarkJRogers92/the-lightkeeper/actions/workflows/pages.yml) runs tests and builds the site on pull requests. Pushes to `main` publish the successful build to GitHub Pages. Only the contents of `dist/` are deployed. The Vite base and game asset paths are relative so the same build runs at a project subpath.
