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
| `Web/js/time-trial-data.js` (new) | Five stable race IDs and names, safe start/finish anchors, and per-race Gold/Silver/Bronze targets. Use IDs `diag-stadium`, `union-kerrytown`, `main-gallup`, `lurie-union`, and `stadium-arb` for persisted records. M1 fills anchors and target values by driving the routes. |
| `Web/js/time-trials.js` (new) | Race menu, endpoint teleports, lifecycle, countdown/timer, finish detection, rank/result display, and calls into progress settlement. |
| `Web/js/car-shop.js` (new) | Five products and prices; Shop UI; calls the progress store for purchases and `ControllerManager.restyleCar` to equip. |
| `Web/js/city-config.js` | Add the curated, drivable Lurie Tower anchor; keep race starts/finishes tied to authored or checked safe anchors. |
| `Web/js/city-map.js` | Add/clear a dedicated race finish marker without setting or overwriting the GPS waypoint. |
| `Web/js/main.js` | Construct one `TimeTrialProgress` and pass that same instance to `TimeTrials` and `CarShop`; connect notices, teleport, mode, restyle, frame, and dispose paths. |

### `TimeTrialProgress`

Construct once in `main.js` before `TimeTrials` or `CarShop`. Public methods: `snapshot()`, `recordResult(raceId, { timeMs, rank })`, `purchase(kind)`, and `owns(kind)`. `rank` on an incoming result is Bronze, Silver, Gold, or Unranked; the saved best rank is the highest medal earned, or `null` until the first medal. Normalize malformed/missing saved data to a $0 wallet and `sports` as owned. Record every completed run, including Unranked runs: `bestMs` is the fastest completed time, while the saved `rank` is the highest medal ever earned, independent of that time. A cancelled run is never recorded. The progress store owns the authoritative Bronze/Silver/Gold totals ($2/$3/$4) and derives a payout from the submitted rank; callers never submit a payout amount. Credit only the difference above that race's prior `paidCents`. `purchase` validates the product, ownership, and balance, then deducts cents and adds ownership in one save; `CarShop.buy` rejects the action while a race is active. Compute the next state, call `save('timeTrials', next)`, and update in-memory/UI state only if the save succeeds. Support version 1 only; reject malformed version-1 data to the documented defaults. If a stored version is unsupported, leave it untouched, expose progress as read-only through `snapshot()`, and reject result/purchase writes with a progress-unavailable notice until the user clears that save.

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

`TimeTrials` public methods: `openMenu()`, `showRace(raceId)`, `teleportToEndpoint(raceId, endpoint)`, `start(raceId)`, `update(dt)`, `cancel(reason)`, `finish()`, and `dispose()`. Internals: `setPhase(phase)`, `rankFor(race, timeMs)`, `crossedFinish(previous, current)`, and `clearRaceVisuals()`. `finish()` passes only `{ timeMs, rank }` to `TimeTrialProgress.recordResult`; the progress store returns whether the save succeeded, the updated snapshot, and the credited cents. Define a new best as a faster `bestMs`; a promotion to a higher medal is reported separately. Format run and target times as `m:ss.mmm`.

Use `performance.now()` for the 3–2–1 countdown and race clock. Start the race clock on GO and compute elapsed time from that monotonic clock, not the capped simulation `dt`; it continues while the map is open or the page is backgrounded. Disable car input during the countdown and enable it on GO. Test a finish only in the running phase. The finish gate is a vertical plane through the authored finish anchor, perpendicular to its heading; it spans the road's drivable width and is tall enough to cover the car. A segment from the previous to current car-center position must cross the opening, in either direction, including when the car moves farther than the gate width in one frame. Endpoint teleports cancel a run before moving the car, so a teleport cannot satisfy the gate check. `dispose()` cancels any active run without saving a result; active runs are never persisted, so a full reload starts idle.

Any teleport (ordinary Teleport, map teleport, or either race endpoint), leaving car mode, starting another activity (including golf or fishing), Reset Game, and disposal cancel an active run without record or payout. Wire cancellation at the shared teleport and mode/activity entry points in `main.js`. Race endpoint teleports start no run; during an active run they cancel it before moving the car. The race finish marker is independent of `CityMapSystem.waypoint`; race start, finish, and cancellation add or clear only the race marker. Endpoint teleports still use the common `teleportTo` helper, including its existing GPS-waypoint clearing behavior.

On a failed progress save, keep the prior progress snapshot and balance. The result view may show the completed time and medal, but must show $0 credited and a save-failed notice; a purchase remains unowned and shows a save-failed notice. Do not claim that a payout was credited or a purchase completed.

For every race card, render all three target values in the menu. The result view repeats those three values and highlights the target achieved or Unranked. While a target is still unset before M1 calibration, show `TBD`; do not silently substitute a guessed target. Each endpoint teleport uses the race's exact safe staging coordinate and heading, selects car mode, and invokes the common `teleportTo`/camera reset path. It starts no run and awards no progress; if a run is active, it cancels that run first.

`CarShop` public methods: `open()`, `buy(kind)`, `equip(kind)`, `render()`, and `dispose()`. Product data: coupe, muscle, GT, roadster at 100 cents; supercar at 200 cents. `buy` checks race state in the operation as well as disabling its UI, then calls `TimeTrialProgress.purchase`. `equip` requires ownership, car mode, no active race, speed below 0.1 m/s, `airborne !== true`, no tumble, and no train, trailer, or machine state; enforce the same predicate in the operation and UI. It then calls `restyleCar({ kind, hex, style })` and `savePlayerState()`. Display current owned/balance states from the shared progress instance, not a second cached wallet.

## Milestones M1–M6

1. **M1 — Progress foundation and route calibration:** implement `TimeTrialProgress` with wallet, owned car kinds, and race records before any payouts. Define the five stable races and ten safe endpoint anchors. Drive each route and set Gold, Silver, and Bronze targets from those runs; check Bronze against the starter Sports car. Define the five Shop product kinds and prices.
2. **M2 — HUD and endpoint teleports:** add Time Trials and Shop controls/popovers. Show all three targets in every race entry. Add start and finish teleport actions for all ten endpoints, sharing each race's safe anchors. Verify car placement, headings, and no timer/payout side effects.
3. **M3 — Race lifecycle:** select car mode, use the golf lifecycle/notices, start at the grid, show 3–2–1/GO, time from GO, and cancel cleanly.
4. **M4 — Finish gate and minimap:** add the world gate and dedicated minimap marker. Detect gate crossing between frames; accept any route. Marker operations do not change the GPS waypoint; endpoint teleports retain the shared teleport helper's normal waypoint-clearing behavior.
5. **M5 — Medals, results, and payouts:** calculate Gold/Silver/Bronze/Unranked from M1 targets. Show all three targets and highlight achieved rank on results. Settle Bronze $2, Silver $3, Gold $4 totals through `TimeTrialProgress`; promote with only the difference and pay no repeat for the same rank.
6. **M6 — Shop purchases, handling, and regression:** buy cars atomically through `TimeTrialProgress`, equip while stopped through `restyleCar`, and verify handling and `carLook` restore. Check Reset Game preserves progress and regress Teleport, golf, map, and other vehicle modes.

## Test plan

- Validate target ordering, `m:ss.mmm` display, equality at every target boundary, Unranked just slower than Bronze, and rank selection for all five routes. Check that completed Unranked runs can set a faster best time without changing the best medal or earning cash.
- Check the race list and results each show Gold, Silver, and Bronze target times, with the achieved medal highlighted. Check TBD handling before calibration.
- Check first Bronze/Silver/Gold payouts, Bronze→Silver/Gold and Silver→Gold difference payouts, no repeat payout for a same-rank PB, and no payout on Unranked/cancelled runs. Check save failures leave the displayed balance and ownership unchanged. Check reload retains wallet, paid totals, and race bests.
- Test all ten race-section teleport actions independently: correct start/finish safe anchor, car mode, clear landing and heading, no timer or payout; during an active run each teleport cancels before moving the car. Include Lurie Tower, Gallup Park, and Arb approaches.
- Check countdown input is blocked until GO, elapsed race time uses the monotonic clock while the map is open or the page is backgrounded, and finish detection handles either crossing direction, high-speed frame crossings, countdown phase, and teleports without false finishes.
- Check every mode/activity/Reset Game cancellation path, plus dispose or reload during a run, leaves no saved result or payout.
- Check every Shop product price, purchase/insufficient funds/already owned, purchase rejection during a race, single-write wallet+ownership persistence, free equip, stopped/grounded-only equip, and saved `carLook` after reload.
- Equip each purchasable kind and verify its geometry and `drive` use that kind's `CAR_HANDLING` values through `restyleCar`; compare model-specific acceleration, speed, braking, grip, and steering. Verify Shop cannot change a car during a race.
- Regression-check golf lifecycle and `golfBest`, Teleport, minimap GPS routing, map open/close, player save/load, and Reset Game progress preservation.
