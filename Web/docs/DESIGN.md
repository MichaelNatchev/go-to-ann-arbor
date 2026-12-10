# Time Trials design

**Scope:** implementation plan for the feature in `docs/SPEC.md`. This change adds documentation only.

## Existing seams

- `index.html` has the HUD toolbar and native Teleport popover; `css/style.css` owns their layout and golf HUD styles. The game has no wallet/payment flow today.
- `js/main.js` wires Teleport, constructs `GolfPlay`, calls `golf.update(dt)`, and disposes the minigame. It also owns `teleportTo`, `selectMode`, `showNotice`, the scene, map, and controller manager.
- `js/golf-play.js` supplies the lifecycle pattern (`start`, `quit`, `update`, `dispose`) and progress handling. Golf bests use `load('golfBest')` / `save('golfBest', ...)`.
- `js/city-map.js` draws the minimap and GPS route. Give Time Trials a dedicated finish-marker field and draw path so the race can mark its finish without setting a GPS waypoint or imposing a route.
- `js/city-config.js` owns `LANDMARKS`, `TELEPORT_LOCATIONS`, and `nearestRoads`; `js/city-geodata.js` supplies named places and roads. Add a curated Lurie Tower car-arrival anchor in `js/city-config.js` after choosing its safe road-side placement.
- `js/traffic.js` keeps road-following traffic routes and entities inside its simulation. Do not attach a Time Trials car to that system for the recommended ghost design.
- `lamp-game.js` exports the existing `save` and `load` functions used for persistent progress.

## Proposed files and interfaces

| File | Responsibility |
| --- | --- |
| `index.html` | Add the toolbar buttons in Teleport, Time Trials, Shop, Map order; race-list and Shop popovers; timer; and result panel. Keep labels and values in text nodes. |
| `css/style.css` | Match toolbar/popover styling; make timer, results, and the Shop legible on touch layouts and with the HUD minimized. |
| `js/time-trial-data.js` (new) | Five stable race IDs, named anchors, tested start-grid and finish-gate coordinates, and Bronze/Silver/Gold/Wolverine time cutoffs. |
| `js/time-trial-progress.js` (new) | Shared versioned progress store for race records, wallet, rank payouts, and owned car kinds. It is the only writer of `timeTrials`. |
| `js/time-trials.js` (new) | `TimeTrials` owns race state, visuals, timing, ghost sampling/playback, rank calculation, results, and cleanup; it settles finished runs through the shared progress store. |
| `js/car-shop.js` (new) | `CarShop` product data and menu; validates purchases through the shared progress store, equips owned cars, formats in-game USD, and reports save failures. |
| `js/city-config.js` | Add the curated Lurie Tower arrival derived from `GEO.places`; reuse existing authored Teleport anchors for the other starts and finishes. |
| `js/city-map.js` | Add `setRaceFinishMarker(point)` / `clearRaceFinishMarker()` and draw the race marker on the minimap without changing `waypoint`. |
| `js/main.js` | Construct/update/dispose `TimeTrials` and `CarShop`; wire both menus to the existing teleport/mode, notice, golf quit, car-restyle, input reset, and scene lifecycle helpers. |

`TimeTrialProgress` public methods: `snapshot()`, `recordResult(raceId, result)`, `purchase(kind)`, and `owns(kind)`. Construct one shared instance in `main.js` and pass it to both features, so neither menu can save a stale copy over the other. `recordResult` computes rank/payout and updates race best, credited total, and wallet in one write. `purchase` checks balance/ownership and updates balance/inventory in one write.

`TimeTrials` public methods: `openMenu()`, `showRace(raceId)`, `teleportToEndpoint(raceId, endpoint)`, `start(raceId)`, `update(dt)`, `cancel(reason)`, `finish()`, and `dispose()`. Internal helpers: `setPhase(phase)`, `samplePlayer(elapsedMs)`, `updateGhost(elapsedMs)`, `crossedFinish(previous, current)`, `rankFor(race, timeMs)`, `payoutFor(rank)`, and `clearRaceVisuals()`. Endpoint teleports call back to `main.js`'s existing car-mode/`teleportTo` flow with the exact staged point and heading used by that race. They do not start or finish a trial. Use frame `dt` for countdown and elapsed time.

`CarShop` public methods: `open()`, `buy(kind)`, `equip(kind)`, `render()`, and `dispose()`. `buy` accepts only listed, unowned kinds and calls `TimeTrialProgress.purchase`; `equip` is free and accepts owned kinds only. Use `ControllerManager.restyleCar` for the current car model and let the existing player save retain the equipped `carLook`. Disable purchases and equipment during an active trial. Show each existing model's name, a one-line feel (agile Coupe, powerful Muscle, planted GT, nimble Roadster, fastest Supercar), price/Owned state, and Buy/Equip button. Keep the first version to lightweight card art or a static vehicle preview so the shop does not create five simulated cars.

Suggested state: `idle → countdown → racing → results`; cancellation returns any active phase to `idle`. Clear the marker, timer, ghost, and gate state on finish/cancel. Starting a run selects car mode, quits golf using its existing lifecycle, and teleports to the race's tested start grid. The timer begins only after the countdown. Detect a segment crossing through the finish-gate volume so a fast car cannot skip it between frames; accept any route to that gate.

Store one record per race under `save('timeTrials', data)`:

```js
{
  version: 1,
  walletCents: 0,
  ownedCars: ['sports'],
  races: {
    'diag-stadium': {
      bestMs: 62341,
      rank: 'Gold',
      paidCents: 400,
      ghost: [{ tMs: 0, x: 0, y: 0, z: 0, heading: 0 }]
    }
  }
}
```

Use product data in `js/car-shop.js`: coupe, muscle, GT, and roadster at 100 cents each; supercar at 200 cents. Sample the car pose at a bounded rate (about 10 Hz), interpolate between samples during translucent, non-colliding playback, and append the exact finish pose. `TimeTrialProgress` loads/validates the record and is the only writer. Compare a run to the ghost loaded at its start. A faster completed run updates best time/rank/ghost; pay only `max(0, newRankPayout - paidCents)` for that race. A faster result in the same rank replaces the best ghost but pays nothing. A purchase deducts cents and adds the car kind to `ownedCars` in the same record write. Update shared/visible state only after a successful save. Keep race-in-progress state transient. A missing record means a $0 wallet, the starter sports car, no ghost, and no rank; malformed records are ignored.

The five Time Trials entries remain visible in the HUD. Expanding one shows its start/finish names and separate teleport controls, plus Race. Teleport controls use each tested start-grid/finish-gate anchor, select car mode, and invoke the common teleport/camera reset helper. Keep this section scrollable on narrow/touch layouts. The Shop shows a balance and five compact cards: Coupe $1, Muscle $1, GT $1, Roadster $1, and Supercar $2. The player's starter Sports is already owned and can be shown as the current car outside the purchasable list. Purchases are permanent, upgrades are free, and no money comes from beating a ghost without improving rank.

## Milestones M1–M6

1. **M1 — Content and economy data:** define stable race IDs, all ten teleportable staged anchors, headings, gates, and rank cutoffs. Confirm safe car placement and reachable approaches. Define the five car kinds, prices, and rank payout table; verify Bronze targets work with the starter sports car.
2. **M2 — HUD menus and endpoint teleports:** add Time Trials and Shop buttons/popovers. Show best/rank and per-race Start/Finish teleport controls. Confirm all ten actions land safely in car mode without starting a run. Render balance, prices, ownership, and Buy/Equip states.
3. **M3 — Race lifecycle:** select car mode, start at the grid, show 3–2–1/GO notices, run the HUD timer, and support cancel/cleanup alongside the golf flow.
4. **M4 — Finish gate and map marker:** add the world gate and dedicated minimap marker; complete on gate crossing while leaving player routing unrestricted.
5. **M5 — Ghost, results, and rewards:** record/play back the previous best; show finish time, rank, win/loss/tie, new-best, cash earned, and balance. Settle the best-rank payout once; a promotion grants only the difference. First runs show that no rival replay exists.
6. **M6 — Wallet, car purchases, and regression:** implement the shared progress store, persist wallet/paid-rank totals/owned car kinds, and complete atomic purchase/equip flows and reload behavior. Confirm reset preserves currency, purchases, and trial records; regression-check Teleport, golf, map, and vehicle modes.

## Test plan

- Check catalog order, stable IDs, map anchors, road-side start placement, headings, gate access, and all four rank boundaries for every race.
- Check toolbar placement beside Teleport/Map, popover dismissal, five rows, empty-state values, keyboard/controller focus, touch layout, and hidden-HUD behavior.
- Check each start lands in a car, the countdown lasts three seconds, the timer starts at GO, updates from frame time, and only a finish-gate crossing ends a run. Try several routes and confirm there are no checkpoints or wrong-way failures.
- Check the finish marker appears and clears on finish/cancel; the gate is visible from the driving approach and crossing between frames still registers.
- Check first-run results, ghost playback/interpolation, non-collision, win/loss/tie comparison, rank, first best, faster best, and slower non-best.
- Check persistence after reload and malformed/missing data. Confirm an interrupted run is discarded and all race visuals/UI are removed.
- Check all ten race endpoint teleports independently: correct named road-side anchor, car mode, clear placement, correct heading, no timer/countdown, and no payout. Include Lurie Tower, Gallup Park, and Arb access anchors.
- Check reward amounts for first Bronze through Wolverine, payout differences on promotions, no repeat payout for same-rank improvements/replays, and no cash for unranked/cancelled runs. Verify three Bronze results fund the $6 shop collection.
- Check each shop price and kind, insufficient-balance and already-owned handling, one-time purchase persistence, free equip, current-car save/restore, and that changing cars is blocked during a race. Check the sports starter remains owned after Reset Game.
- Regression-check golf start/quit/resume and `golfBest`, existing Teleport behavior, minimap GPS routing, map open/close, and car input after a race.
