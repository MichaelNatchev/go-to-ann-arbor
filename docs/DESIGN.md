# Time Trials and Shop design

**Scope:** implementation plan for `docs/SPEC.md`; documentation only in this change.

## Existing code paths

- `Web/index.html` and `Web/css/style.css` define the HUD toolbar, native popovers, and golf HUD treatment.
- `Web/js/main.js` owns `teleportTo`, `selectMode`, `showNotice`, `GolfPlay`, `CityMapSystem`, `ControllerManager`, per-frame updates, and `savePlayerState()`.
- `Web/js/golf-play.js` is the lifecycle reference for start/update/cancel/dispose and notices.
- `Web/lamp-game.js` provides the existing `save`/`load` API. There is no current wallet, currency, or payment flow; implement dollars as local game data only.
- `Web/js/city-config.js` provides `LANDMARKS`, `TELEPORT_LOCATIONS`, and `nearestRoads`; `Web/js/city-geodata.js` contains the named map places and roads.
- `Web/js/cars.js` exports `BODY_SPECS` for coupe, muscle, GT, roadster, and supercar. `Web/js/controllers.js` owns the private `CAR_HANDLING` table and `carDrive(kind)`.

## Car handling: confirmed path

Handling is keyed by model kind in `Web/js/controllers.js`: `carDrive(kind)` combines the base drive with `CAR_HANDLING[kind]`. `createCarEntity(look)` stores that result as the car's `drive`. `ControllerManager.restyleCar(look)` builds a fresh entity for `look.kind`, assigns that entity state (including `drive`) onto the existing car, preserves its position and heading, and updates `carLook`. Therefore Shop Equip must call `restyleCar` with the purchased model's `kind`; changing only `hex`/paint would not equip the model. The existing load path also calls `restyleCar(saved.carLook)`, while `savePlayerState()` persists `carLook`.

`createCarEntity` initializes a new car at speed zero, and `restyleCar` replaces the current dynamic state with that fresh state. Only allow Equip when the player car is stopped and grounded, and disable it during a race. Do not expose or mutate `CAR_HANDLING` from the Shop; select a model kind and let the existing controller path apply its speed, acceleration, braking, grip, and steering values.

## Proposed files and interfaces

| File | Responsibility |
| --- | --- |
| `docs/SPEC.md` | Product behavior, map check, medals, payout schedule, Shop, and endpoint teleport behavior. |
| `Web/index.html` | HUD order Teleport / Time Trials / Shop / Map; race and Shop popovers; timer and results. |
| `Web/css/style.css` | Toolbar/popover styling, three target times per race, results and balance on touch and small screens. |
| `Web/js/time-trial-progress.js` (new) | M1 foundation: load/validate the versioned wallet, owned car kinds, and race records; the only writer for `timeTrials`. |
| `Web/js/time-trial-data.js` (new) | Five race IDs and names, safe start/finish anchors, and per-race Gold/Silver/Bronze targets. M1 fills target values by driving the routes. |
| `Web/js/time-trials.js` (new) | Race menu, endpoint teleports, lifecycle, countdown/timer, finish detection, rank/result display, and calls into progress settlement. |
| `Web/js/car-shop.js` (new) | Five products and prices; Shop UI; calls the progress store for purchases and `ControllerManager.restyleCar` to equip. |
| `Web/js/city-config.js` | Add the curated, drivable Lurie Tower anchor; keep race starts/finishes tied to authored or checked safe anchors. |
| `Web/js/city-map.js` | Add/clear a dedicated race finish marker without setting or overwriting the GPS waypoint. |
| `Web/js/main.js` | Construct one `TimeTrialProgress` and pass that same instance to `TimeTrials` and `CarShop`; connect notices, teleport, mode, restyle, frame, and dispose paths. |

### `TimeTrialProgress`

Construct once in `main.js` before `TimeTrials` or `CarShop`. Public methods: `snapshot()`, `recordResult(raceId, result)`, `purchase(kind)`, and `owns(kind)`. Normalize malformed/missing saved data to a $0 wallet and `sports` as owned. `recordResult` stores best time and medal and credits only a higher total payout than previously recorded for that race. `purchase` validates the product, ownership, and balance, then deducts cents and adds ownership in one save. Compute the next state, call `save('timeTrials', next)`, and update in-memory/UI state only if the save succeeds.

Suggested initial shape:

```js
{
  version: 1,
  walletCents: 0,
  ownedCars: ['sports'],
  races: {
    'diag-stadium': { bestMs: 62341, rank: 'Silver', paidCents: 300 }
  }
}
```

Keep `TimeTrialProgress` in M1, before payout or purchase UI work. Store target times in race data, not per-user progress. Store equipped selection in the existing player `carLook` save; do not reset wallet, owned cars, or race records from Reset Game.

### `TimeTrials` and `CarShop`

`TimeTrials` public methods: `openMenu()`, `showRace(raceId)`, `teleportToEndpoint(raceId, endpoint)`, `start(raceId)`, `update(dt)`, `cancel(reason)`, `finish()`, and `dispose()`. Internals: `setPhase(phase)`, `rankFor(race, timeMs)`, `payoutFor(rank)`, `crossedFinish(previous, current)`, and `clearRaceVisuals()`. At finish, pass the time, best-rank result, and rank's total payout in cents to `TimeTrialProgress.recordResult`.

For every race card, render all three target values in the menu. The result view repeats those three values and highlights the target achieved or Unranked. While a target is still unset before M1 calibration, show `TBD`; do not silently substitute a guessed target. Each endpoint teleport uses the race's exact safe staging coordinate and heading, selects car mode, and invokes the common `teleportTo`/camera reset path. It never changes race phase or progress.

`CarShop` public methods: `open()`, `buy(kind)`, `equip(kind)`, `render()`, and `dispose()`. Product data: coupe, muscle, GT, roadster at 100 cents; supercar at 200 cents. `buy` calls `TimeTrialProgress.purchase`; `equip` checks `owns(kind)` and stopped/grounded/race state, then calls `restyleCar({ kind, hex, style })` and `savePlayerState()`. Display current owned/balance states from the shared progress instance, not a second cached wallet.

## Milestones M1–M6

1. **M1 — Progress foundation and route calibration:** implement `TimeTrialProgress` with wallet, owned car kinds, and race records before any payouts. Define the five stable races and ten safe endpoint anchors. Drive each route and set Gold, Silver, and Bronze targets from those runs; check Bronze against the starter Sports car. Define the five Shop product kinds and prices.
2. **M2 — HUD and endpoint teleports:** add Time Trials and Shop controls/popovers. Show all three targets in every race entry. Add start and finish teleport actions for all ten endpoints, sharing each race's safe anchors. Verify car placement, headings, and no timer/payout side effects.
3. **M3 — Race lifecycle:** select car mode, use the golf lifecycle/notices, start at the grid, show 3–2–1/GO, time from GO, and cancel cleanly.
4. **M4 — Finish gate and minimap:** add the world gate and dedicated minimap marker. Detect gate crossing between frames; accept any route and preserve existing GPS waypoints.
5. **M5 — Medals, results, and payouts:** calculate Gold/Silver/Bronze/Unranked from M1 targets. Show all three targets and highlight achieved rank on results. Settle Bronze $2, Silver $3, Gold $4 totals through `TimeTrialProgress`; promote with only the difference and pay no repeat for the same rank.
6. **M6 — Shop purchases, handling, and regression:** buy cars atomically through `TimeTrialProgress`, equip while stopped through `restyleCar`, and verify handling and `carLook` restore. Check Reset Game preserves progress and regress Teleport, golf, map, and other vehicle modes.

## Test plan

- Validate target ordering, display format, equality at every target boundary, Unranked just slower than Bronze, and rank selection for all five routes.
- Check the race list and results each show Gold, Silver, and Bronze target times, with the achieved medal highlighted. Check TBD handling before calibration.
- Check first Bronze/Silver/Gold payouts, Bronze→Silver/Gold and Silver→Gold difference payouts, no repeat payout for a same-rank PB, and no payout on Unranked/cancelled runs. Check reload retains wallet, paid totals, and race bests.
- Test all ten race-section teleport actions independently: correct start/finish safe anchor, car mode, clear landing and heading, no timer or payout. Include Lurie Tower, Gallup Park, and Arb approaches.
- Check every Shop product price, purchase/insufficient funds/already owned, single-write wallet+ownership persistence, free equip, stopped-only equip, and saved `carLook` after reload.
- Equip each purchasable kind and verify its geometry and `drive` use that kind's `CAR_HANDLING` values through `restyleCar`; compare model-specific acceleration, speed, braking, grip, and steering. Verify Shop cannot change a car during a race.
- Regression-check golf lifecycle and `golfBest`, Teleport, minimap GPS routing, map open/close, player save/load, and Reset Game progress preservation.
