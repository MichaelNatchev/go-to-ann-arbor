# Time Trials and Shop design

**Scope:** M1 and M2 are complete. This implementation session covers M3–M6 as the requested Race, Results, Targets, and Shop steps.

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
| `Web/index.html` | HUD order Teleport / Time Trials / Shop / Map; race and Shop popovers. |
| `Web/css/style.css` | Toolbar/popover styling, three target times per race, results and balance on touch and small screens. |
| `Web/js/time-trial-progress.js` (new) | M1 foundation: load/validate the versioned wallet, owned car kinds, and race records; own canonical car prices and payout totals; the only writer for `timeTrials`. |
| `Web/js/time-trial-data.js` (new) | Export `TIME_TRIAL_ENDPOINTS` and `TIME_TRIAL_RACES`. `TIME_TRIAL_ENDPOINTS` is keyed by the eight stable endpoint IDs `diag`, `stadium`, `union`, `kerrytown`, `mainst`, `gallup`, `lurie`, and `arb`; races that share a place reference the same endpoint object. Each race has `{ id, name, start, finish, targets: { goldMs, silverMs, bronzeMs } }`; each endpoint has `{ id, name, x, z, heading }`. Use race IDs `diag-stadium`, `union-kerrytown`, `main-gallup`, `lurie-union`, and `stadium-arb` for persisted records. M1 authors coordinates and headings on paved, drivable road surfaces, including the curated Lurie Tower approach, with heading aligned to the road; M2 validates placement and M5 calibrates targets. Headings are radians in the game's world convention: zero faces south (+z). All M1 targets are `null`. When populated in M5, target times are positive safe integer milliseconds ordered `goldMs < silverMs < bronzeMs`; a race with any null target remains Unranked, independently of other races. |
| `Web/js/time-trial-progress.check.js` (new) | Export a browser console check for save/load, purchases, and payout promotions using an in-memory adapter. It does not run on import. |
| `Web/js/time-trials.js` (new) | M2 race menu and endpoint teleports. Later milestones add lifecycle, countdown/timer, finish detection, rank/result display, and calls into progress settlement. |
| `Web/js/car-shop.js` (new) | Five products and prices; Shop UI; calls the progress store for purchases and `ControllerManager.restyleCar` to equip. |
| `Web/js/city-map.js` | Add/clear a dedicated race finish marker without setting or overwriting the GPS waypoint. |
| `Web/js/main.js` | In M2, construct one `TimeTrialProgress` when its UI consumers are added and pass that same instance to `TimeTrials` and `CarShop`; connect endpoint teleports, car mode, restyle, save, popover closing, and split-screen availability. Later milestones add race lifecycle/frame/dispose wiring. M1 adds no `main.js` wiring. |

### M2 approved interface details

The toolbar controls are ordered **Teleport**, **Time Trials**, **Shop**, **Map**. The Time Trials menu lists all five races, each with best time, best rank, and Gold/Silver/Bronze targets; unset values display as `—`. Expanding a race shows a disabled **Race** action until M3 and **Teleport to start** / **Teleport to finish** actions. Endpoint teleports select car mode and call the common `teleportTo` helper with the authored endpoint coordinate and heading. They do not start or display a timer and do not award progress.

The Shop shows the live wallet balance, Sports as already owned, then Coupe, Muscle, GT, Roadster ($1), and Supercar ($2), with Buy or Equip actions according to ownership. Equipping an owned car calls `restyleCar` with its kind, preserving the current paint and style so the controller rebuilds model-specific handling; it also saves the existing player `carLook`. Time Trials and Shop are disabled and hidden while split screen is drawn. M2 does not add a race timer, race state, or race completion logic.

### `TimeTrialProgress`

M1 implements the class without constructing it in `main.js`; M2 constructs one instance when its UI consumers are added. The constructor accepts `{ saveFn, loadFn }`, defaulting to the imported Lamp `save` and `load`; `saveFn(name, value)` must return a boolean and `loadFn(name)` returns a value or `null`. A thrown load is treated as invalid data; a thrown save is a failed save. The M1 console check injects an in-memory adapter. Public methods: `snapshot()`, `recordResult(raceId, { timeMs, rank })`, `purchase(kind)`, and `owns(kind)`. `snapshot()` returns a deep defensive copy. `rank` on an incoming result is Bronze, Silver, Gold, or Unranked; `timeMs` must be a finite positive number and is rounded to the nearest integer millisecond before saving, rejecting a rounded value outside the positive safe-integer range. The saved best rank is the highest medal earned, or `null` until the first medal. Missing, invalid, or corrupted saved data, including unsupported versions, starts fresh with a $0 wallet and `sports` as owned; fresh defaults are not written until the next successful mutation. Validate the entire version-1 document: `walletCents` must be a nonnegative safe integer; ownership must contain unique known kinds (`sports` plus the five priced products) and `sports`; race keys must be known IDs; and each record must have a positive safe-integer `bestMs`, a valid saved rank or `null`, and `paidCents` equal to that rank's total ($0/$2/$3/$4). Validate that wallet cents equal total recorded payouts minus the prices of all owned non-starter cars. Extra properties are ignored. Any invalid field or invariant discards the whole saved document to defaults; do not repair partial data. Process and settle each completed run, including Unranked runs, but retain only aggregate personal records rather than run history: `bestMs` is the fastest completed time, while the saved `rank` is the highest medal ever earned, independent of that time. Thus an Unranked run can improve `bestMs` without changing rank or wallet. A cancelled run is never recorded. The progress store owns the authoritative Bronze/Silver/Gold totals ($2/$3/$4) and derives a payout from the submitted rank; callers never submit a payout amount. Credit only the difference above that race's prior `paidCents`. The progress store exports the canonical `TIME_TRIAL_CAR_PRICES` object: `{ coupe: 100, muscle: 100, gt: 100, roadster: 100, supercar: 200 }` cents. `CarShop` reads that same table and rejects purchases while a race is active. Compute the next state, call `save('timeTrials', next)`, and update in-memory/UI state only if the save succeeds. Concurrent edits from multiple tabs are out of scope; the latest successful save wins.

`recordResult` returns `{ ok, reason, snapshot, creditedCents, bestTimeImproved, rankPromoted }`. `bestTimeImproved` is true when no completed time existed or the submitted rounded time is faster; `rankPromoted` is true only when the result earns a higher medal than the saved rank, including the first medal, and false for Unranked. `Unranked` is never stored as a rank: an Unranked-only record has `rank: null` and `paidCents: 0`. `purchase` returns `{ ok, reason, snapshot }`. Success uses `ok: true` and `reason: null`; failure uses `ok: false` and a reason such as `invalid-race`, `invalid-result`, `unknown-car`, `already-owned`, `insufficient-funds`, or `save-failed`. A failed save leaves the entire in-memory snapshot unchanged and reports zero credited cents. `owns` returns a boolean.

Example populated version-1 save (Silver earned on one race; this is not the fresh default):

```js
{
  version: 1,
  walletCents: 300,
  ownedCars: ['sports'],
  races: {
    'diag-stadium': { bestMs: 62341, rank: 'Silver', paidCents: 300 }
  }
}
```

M1 implements `TimeTrialProgress` with settlement methods before HUD, race lifecycle, or Shop UI work. Store target times in race data, not per-user progress. Store equipped selection in the existing player `carLook` save; do not reset wallet, owned cars, or race records from Reset Game. Time Trials are for player 1 only and are disabled while split screen is active.

The browser console check is invoked from the game page with `const { runTimeTrialProgressCheck } = await import('./js/time-trial-progress.check.js'); runTimeTrialProgressCheck();`. It returns `{ ok: true, checks }`, logs the passed check count, and throws on the first failed assertion. It never touches the real `timeTrials` save because it injects an in-memory adapter.

### `TimeTrials` and `CarShop`

`TimeTrials` public methods: `openMenu()`, `showRace(raceId)`, `teleportToEndpoint(raceId, endpoint)`, `start(raceId)`, `update(dt)`, `cancel(reason)`, `finish()`, and `dispose()`. Internals: `setPhase(phase)`, `rankFor(race, timeMs)`, `crossedFinish(previous, current)`, and `clearRaceVisuals()`. `finish()` passes only `{ timeMs, rank }` to `TimeTrialProgress.recordResult`; the progress store returns whether the save succeeded, the updated snapshot, and the credited cents. Define a new best as a faster `bestMs`; a promotion to a higher medal is reported separately. Format run and target times as `m:ss.mmm`.

Use `performance.now()` for the 3–2–1 countdown and race clock. Start the race clock on GO and compute elapsed time from that monotonic clock, not the capped simulation `dt`; it continues while the map is open or the page is backgrounded. Disable car input during the countdown and enable it on GO. Test a finish only in the running phase. The finish gate is a vertical plane through the authored finish anchor, perpendicular to its heading; it spans the road's drivable width and is tall enough to cover the car. A segment from the previous to current car-center position must cross the opening, in either direction, including when the car moves farther than the gate width in one frame. Endpoint teleports cancel a run before moving the car, so a teleport cannot satisfy the gate check. `dispose()` cancels any active run without saving a result; active runs are never persisted, so a full reload starts idle.

Any teleport (ordinary Teleport, map teleport, or either race endpoint), leaving car mode, starting another activity (including golf or fishing), Reset Game, and disposal cancel an active run without record or payout. Wire cancellation at the shared teleport and mode/activity entry points in `main.js`. Race endpoint teleports start no run; during an active run they cancel it before moving the car. The race finish marker is independent of `CityMapSystem.waypoint`; race start, finish, and cancellation add or clear only the race marker. Endpoint teleports still use the common `teleportTo` helper, including its existing GPS-waypoint clearing behavior.

On a failed progress save, keep the prior progress snapshot and balance. The result view may show the completed time and medal, but must show $0 credited and a save-failed notice; a purchase remains unowned and shows a save-failed notice. Do not claim that a payout was credited or a purchase completed.

For every race card, render all three target values in the menu. In M2, unset menu values display as `—`; later result views repeat all three values and highlight the target achieved or Unranked, showing `TBD` for targets still unset before M5 calibration. Each endpoint teleport uses the race's exact safe staging coordinate and heading, selects car mode, and invokes the common `teleportTo`/camera reset path. It starts no run and awards no progress; in later milestones, if a run is active, it cancels that run first.

`CarShop` public methods: `open()`, `buy(kind)`, `equip(kind)`, `render()`, and `dispose()`. Product data: coupe, muscle, GT, roadster at 100 cents; supercar at 200 cents. Product card copy, handling descriptions, and paint/style presentation are M2 UI decisions. `buy` checks race state in the operation as well as disabling its UI, then calls `TimeTrialProgress.purchase`. `equip` requires ownership, car mode, no active race, speed below 0.1 m/s, `airborne !== true`, no tumble, and no train, trailer, or machine state; enforce the same predicate in the operation and UI. It then calls `restyleCar({ kind, hex, style })` and `savePlayerState()`. Display current owned/balance states from the shared progress instance, not a second cached wallet.

## Milestones M1–M6

1. **M1 — Progress foundation and race data:** implement `TimeTrialProgress` with wallet, ownership, race records, and payout/purchase settlement; define five stable races with ten start/finish references to eight shared endpoint anchors; set Gold/Silver/Bronze targets to `null` placeholders. Add a small console check for save/load, purchase, and payout differences. Do not add HUD or race logic.
2. **M2 — HUD and endpoint teleports:** settle UI details; add Time Trials and Shop controls/popovers. Show all three targets in every race entry. Add start and finish teleport actions for all ten endpoints, sharing each race's safe anchors. Verify car placement, headings, and no timer/payout side effects.
3. **M3 — Race lifecycle:** select car mode, use the golf lifecycle/notices, start at the grid, show 3–2–1/GO, time from GO, and cancel cleanly.
4. **M4 — Finish gate and minimap:** add the world gate and dedicated minimap marker. Detect gate crossing between frames; accept any route. Marker operations do not change the GPS waypoint; endpoint teleports retain the shared teleport helper's normal waypoint-clearing behavior.
5. **M5 — Medals, results, targets, and payouts:** derive positive millisecond targets from each directed shortest road-network route between its authored anchors: Gold near 18 m/s, Silver near 14 m/s, Bronze near 10 m/s, with Bronze eased enough for the starter Sports car. If any target for a given race is unset, only that race remains Unranked; fully calibrated races can still award ranks. Round elapsed time to the nearest millisecond before comparing integer millisecond targets. Calculate Gold/Silver/Bronze/Unranked, show all three targets and highlight the achieved rank, then settle Bronze $2, Silver $3, Gold $4 totals through `TimeTrialProgress`; promote with only the difference and pay no repeat for the same rank.
6. **M6 — Shop purchases, handling, and regression:** buy cars atomically through `TimeTrialProgress`, equip while stopped through `restyleCar`, and verify handling and `carLook` restore. Check Reset Game preserves progress and regress Teleport, golf, map, and other vehicle modes.

Implementation status: M1–M6 implementation is complete. Shop purchases use the shared progress store; Equip checks the car state, applies the selected model through `restyleCar`, and saves `carLook`. Reset Game leaves the separate TimeTrialProgress save intact. The only runtime check requested for this implementation was one errors-only headless browser launch; the broader gameplay regression list below was not rerun. Targets use shortest mapped road-network route lengths between the authored anchors, with Gold/Silver averages near 18/14 m/s and an easier starter-car Bronze average near 9 m/s.

## Test plan

- Run the M1 console check with an in-memory adapter to verify versioned save/load round-tripping, starter Sports ownership, successful and rejected purchases, Bronze/Silver/Gold payout promotion differences, and that a simulated failed save leaves the complete prior snapshot unchanged.

- Validate target ordering, `m:ss.mmm` display, equality at every target boundary, Unranked just slower than Bronze, and rank selection for all five routes. Check that completed Unranked runs can set a faster best time without changing the best medal or earning cash.
- Check the race list and results each show Gold, Silver, and Bronze target times, with the achieved medal highlighted. Check TBD handling before calibration.
- Check first Bronze/Silver/Gold payouts, Bronze→Silver/Gold and Silver→Gold difference payouts, no repeat payout for a same-rank PB, and no payout on Unranked/cancelled runs. Check save failures leave the displayed balance and ownership unchanged. Check reload retains wallet, paid totals, and race bests.
- Test all ten race-section teleport actions independently: correct start/finish safe anchor, car mode, clear landing and heading, no timer or payout; during an active run each teleport cancels before moving the car. Include Lurie Tower, Gallup Park, and Arb approaches.
- Check countdown input is blocked until GO, elapsed race time uses the monotonic clock while the map is open or the page is backgrounded, and finish detection handles either crossing direction, high-speed frame crossings, countdown phase, and teleports without false finishes.
- Check every mode/activity/Reset Game cancellation path, plus dispose or reload during a run, leaves no saved result or payout.
- Check every Shop product price, purchase/insufficient funds/already owned, purchase rejection during a race, single-write wallet+ownership persistence, free equip, stopped/grounded-only equip, and saved `carLook` after reload.
- Equip each purchasable kind and verify its geometry and `drive` use that kind's `CAR_HANDLING` values through `restyleCar`; compare model-specific acceleration, speed, braking, grip, and steering. Verify Shop cannot change a car during a race.
- Regression-check golf lifecycle and `golfBest`, Teleport, minimap GPS routing, map open/close, player save/load, and Reset Game progress preservation.
