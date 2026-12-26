# The Lightkeeper development handoff

Start with [the live game](https://markjrogers92.github.io/the-lightkeeper/) and the [local setup](../README.md). Both watches are playable. The title scene renders the actual island and changes with the selected night.

## What to edit

| Area | Files and responsibilities |
| --- | --- |
| Entry and controls | `index.html` defines the UI. `lightkeeper/main.js` starts Three.js and loads models. `controls.js`, `interface.js` and `watch.css` handle interactions, menus and touch layouts. |
| Shared game loop | `lightkeeper/game.js` owns player movement, camera, cues, objectives, transitions and the saved passage. `watch.js` holds the first watch’s rules and the walking boundaries. |
| Night One | `meridian.js` handles the steamer, motion, lights, smoke, wake and figures. `watch.js` contains the ignition and shutter signals. |
| Night Two | `channel.js` defines the bell, flashes, observation timing and boat course. `second.js` connects those rules to the camera and UI. `flotilla.js` renders the buoys, boat and passenger. |
| Island and tower | `sea.js` handles sky, sea, clouds, weather, aurora and fog. `basalt.js` handles cliffs and spray. `tower.js`, `station.js`, `stair.js` and `geometry.js` build the station, lights, stairs and props. |
| Audio | `sound.js` synthesizes wind, surf, bells and mechanical effects with Web Audio. |
| Rendering library | `vendor/afterglow/` contains the compiled runtime used by the game. Edit the game modules for graphics changes. The build has no dependency on a private source repository. |

Except for the root HTML file, the game modules listed above are under `lightkeeper/`. Measurements use metres. World up is +Y, north is −Z and compass bearings increase clockwise. The development server exposes `window.watchTest` for inspecting the scene. The production build omits it.

## Playtest routes

These notes give away puzzle solutions.

1. **Night One.** Enter, read the register, climb, wind the mechanism and strike in the green band. Try missing once. Walk through the north opening and hold the ship in the glass. Repeat its three flashes. Give a passage, watch the ship, descend and sign the register. Test both routes.
2. **Night Two.** Read the desk entry, leave by the south door and turn west before the first rope post. Pull three times with a pause between strokes. Count the answering strokes. From the gallery, read both buoys through the glass. Their order varies. The journal records both counts. Hold the beam on the buoy you choose and steer left or right. The boat waits if the beam slips away. Return to the bell. The buoy and final choice produce four endings.
3. **Continuity.** After signing, continue directly or reload and select Night Two. The course is stored under `harrow-course` and preferences under `harrow-options` on the current origin. A fresh browser can start either night.
4. **Regression checks.** Run `npm test`, `npm run build` and `npm run smoke`. Check both renderers, the stair landing in both directions, the gallery doorway, reduced motion, pause and narrow screens. The stair treads, opening, clearance tests and collision boundaries share the dimensions in `stair.js`.

## Scripted Blender assets

The game uses the 12 GLBs in `public/models/`. For each asset, `models/<name>/model.py` describes the geometry, `spec.json` defines the measurements and `review/clay_sheet.png` shows the shapes. The ship, shutter lamp and bell have modeling references. The buoy shares the bell’s reference.

Install Blender and Python 3 to change a prop. If needed set `BLENDER_EXE` to the Blender executable. From the project root, for example, run

```sh
npm run model -- fogbell semaphore
npm test
npm run build
```

Omit the names to rebuild all props. The tool uses the bundled MIT-licensed Blender modeling scripts to check geometry and render a review sheet. It saves a local editable `review/model.blend`, then exports the checked scene to the corresponding GLB. Keep the script, size specification, review sheet and GLB together when you change a prop.

The exporter groups parts by their `finish` material name and optional `joint`. Movable parts in a joint must share the same Blender world-space XYZ `pivot`. The optic uses `Carriage` and `Winder`, the lamp uses `Blade0` through `Blade6`, and the bell uses `Yoke` and `Clapper`. The game assigns materials at load time. Preserve these names or update the code that consumes them.

The small hurricane lantern has two pre-existing geometry warnings on the wire guard rings. The GLB exports successfully. The checked-in asset is the one used in the game.

## Hosting

The [Pages workflow](../.github/workflows/pages.yml) deploys the Vite build from `main`. Project URLs sit under `/the-lightkeeper/`. Keep URLs relative to the page or use Vite’s base URL. Checks on pull requests do not deploy the site.
