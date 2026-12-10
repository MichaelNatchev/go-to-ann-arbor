# Time Trials design

**Scope:** implementation plan for the feature in `docs/SPEC.md`. This change adds documentation only.

## Existing seams

- `index.html` has the HUD toolbar and native Teleport popover; `css/style.css` owns their layout and golf HUD styles.
- `js/main.js` wires Teleport, constructs `GolfPlay`, calls `golf.update(dt)`, and disposes the minigame. It also owns `teleportTo`, `selectMode`, `showNotice`, the scene, map, and controller manager.
- `js/golf-play.js` supplies the lifecycle pattern (`start`, `quit`, `update`, `dispose`) and progress handling. Golf bests use `load('golfBest')` / `save('golfBest', ...)`.
- `js/city-map.js` draws the minimap and GPS route. Give Time Trials a dedicated finish-marker field and draw path so the race can mark its finish without setting a GPS waypoint or imposing a route.
- `js/city-config.js` owns `LANDMARKS`, `TELEPORT_LOCATIONS`, and `nearestRoads`; `js/city-geodata.js` supplies named places and roads. Add a curated Lurie Tower car-arrival anchor in `js/city-config.js` after choosing its safe road-side placement.
- `js/traffic.js` keeps road-following traffic routes and entities inside its simulation. Do not attach a Time Trials car to that system for the recommended ghost design.
- `lamp-game.js` exports the existing `save` and `load` functions used for persistent progress.

## Proposed files and interfaces

| File | Responsibility |
| --- | --- |
| `index.html` | Add the toolbar button, race-list popover, timer, and result panel. Keep labels and values in text nodes. |
| `css/style.css` | Match toolbar/popover styling; make timer and results legible on touch layouts and with the HUD minimized. |
| `js/time-trial-data.js` (new) | Five stable race IDs, named anchors, tested start-grid and finish-gate coordinates, and Bronze/Silver/Gold/Wolverine time cutoffs. |
| `js/time-trials.js` (new) | `TimeTrials` owns state, visuals, timing, ghost sampling/playback, rank calculation, persistence, and cleanup. |
| `js/city-config.js` | Add the curated Lurie Tower arrival derived from `GEO.places`; reuse existing authored Teleport anchors for the other starts and finishes. |
| `js/city-map.js` | Add `setRaceFinishMarker(point)` / `clearRaceFinishMarker()` and draw the race marker on the minimap without changing `waypoint`. |
| `js/main.js` | Construct and update `TimeTrials`; wire the menu to the existing teleport/mode, notice, golf quit, input reset, and scene lifecycle helpers. |

`TimeTrials` public methods: `openMenu()`, `start(raceId)`, `update(dt)`, `cancel(reason)`, `finish()`, `dispose()`. Internal helpers: `setPhase(phase)`, `samplePlayer(elapsedMs)`, `updateGhost(elapsedMs)`, `crossedFinish(previous, current)`, `rankFor(race, timeMs)`, `saveBest(raceId, result)`, and `clearRaceVisuals()`. Use frame `dt` for countdown and elapsed time. `main.js` remains responsible for the common Teleport and camera reset path via callbacks passed to the class.

Suggested state: `idle → countdown → racing → results`; cancellation returns any active phase to `idle`. Clear the marker, timer, ghost, and gate state on finish/cancel. Starting a run selects car mode, quits golf using its existing lifecycle, and teleports to the race's tested start grid. The timer begins only after the countdown. Detect a segment crossing through the finish-gate volume so a fast car cannot skip it between frames; accept any route to that gate.

Store one record per race under `save('timeTrials', data)`:

```js
{
  version: 1,
  races: {
    'diag-stadium': {
      bestMs: 62341,
      rank: 'Gold',
      ghost: [{ tMs: 0, x: 0, y: 0, z: 0, heading: 0 }]
    }
  }
}
```

Sample the car pose at a bounded rate (about 10 Hz), interpolate between samples during translucent, non-colliding playback, and append the exact finish pose. Load and validate this record when `TimeTrials` is constructed. Compare a run to the ghost loaded at its start; only replace the best time, rank, and ghost after a faster completed run. Keep race-in-progress state transient. A missing record means no ghost and no rank; malformed records are ignored.

## Milestones M1–M6

1. **M1 — Catalog and road placement:** define stable IDs, map anchors, start headings, finish gates, and rank cutoffs. Confirm safe car placement and reachable gate approaches for all five routes, especially the Diag, Lurie Tower, Gallup Park, and Arb perimeter.
2. **M2 — Menu and records view:** add the HUD button/popover and render all five races with saved best/rank or empty values. Wire open/dismiss behavior and input focus.
3. **M3 — Race lifecycle:** select car mode, start at the grid, show 3–2–1/GO notices, run the HUD timer, and support cancel/cleanup alongside the golf flow.
4. **M4 — Finish gate and map marker:** add the world gate and dedicated minimap marker; complete on gate crossing while leaving player routing unrestricted.
5. **M5 — Ghost rival and results:** record/play back the previous best, add rank cutoffs, and show finish time, rank, win/loss/tie, and new-best. First runs show that no rival replay exists.
6. **M6 — Persistence and regression:** validate the versioned `timeTrials` record, reload behavior, disposal, and interactions with Teleport, golf, map, and other vehicle modes.

## Test plan

- Check catalog order, stable IDs, map anchors, road-side start placement, headings, gate access, and all four rank boundaries for every race.
- Check toolbar placement beside Teleport/Map, popover dismissal, five rows, empty-state values, keyboard/controller focus, touch layout, and hidden-HUD behavior.
- Check each start lands in a car, the countdown lasts three seconds, the timer starts at GO, updates from frame time, and only a finish-gate crossing ends a run. Try several routes and confirm there are no checkpoints or wrong-way failures.
- Check the finish marker appears and clears on finish/cancel; the gate is visible from the driving approach and crossing between frames still registers.
- Check first-run results, ghost playback/interpolation, non-collision, win/loss/tie comparison, rank, first best, faster best, and slower non-best.
- Check persistence after reload and malformed/missing data. Confirm an interrupted run is discarded and all race visuals/UI are removed.
- Regression-check golf start/quit/resume and `golfBest`, existing Teleport behavior, minimap GPS routing, map open/close, and car input after a race.
