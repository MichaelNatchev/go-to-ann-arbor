## 1. What the document is trying to accomplish

[docs/DESIGN.md](/home/michael/498/hackathon3/docs/DESIGN.md) is an implementation plan for the Ann Arbor Time Trials and Shop described in [docs/SPEC.md](/home/michael/498/hackathon3/docs/SPEC.md). It says the current change is documentation only; the proposed work is split into six milestones, from progress storage and race data through race UI, timing, finish detection, payouts, and car purchases.

The feature adds five free-route driving races. Players can teleport to each race’s start or finish, race for Bronze, Silver, or Gold medals, earn fictional local dollars, and use that balance to buy and equip five modeled cars. The design emphasizes preserving existing controller, save, teleport, and map paths.

## 2. How the system currently works for this feature

- **HUD and teleports:** [Web/index.html](/home/michael/498/hackathon3/Web/index.html) has a Teleport popover and Map control, but no Time Trials or Shop controls. In [Web/js/main.js](/home/michael/498/hackathon3/Web/js/main.js), the shared `teleportTo` helper moves the active player, resets input and camera state, and clears the map’s GPS waypoint. Ordinary Teleport buttons can switch to a required mode before using it.
- **Map:** [Web/js/city-map.js](/home/michael/498/hackathon3/Web/js/city-map.js) maintains a GPS `waypoint`, draws a route to it, and clears it when the player arrives or teleports. The proposed race finish marker does not exist yet; the design requires it to be independent of that waypoint.
- **Race locations:** [Web/js/city-config.js](/home/michael/498/hackathon3/Web/js/city-config.js) supplies landmarks, named Teleport locations, and `nearestRoads`; [Web/js/city-geodata.js](/home/michael/498/hackathon3/Web/js/city-geodata.js) supplies underlying place and road data. Existing arrivals are not all race-ready staging points: for example, the config describes the Gallup arrival at its canoe livery and the Arb arrival in the woods. The design says Lurie Tower has a named map point but no authored Teleport location.
- **Cars and handling:** [Web/js/cars.js](/home/michael/498/hackathon3/Web/js/cars.js) defines the car body specs, including the starter `sports` car and proposed Shop models. In [Web/js/controllers.js](/home/michael/498/hackathon3/Web/js/controllers.js), `carDrive(kind)` combines base drive settings with the private `CAR_HANDLING[kind]` table. `createCarEntity` uses that handling and starts the car at zero speed. `restyleCar` builds a fresh entity for the selected kind, preserves position and heading, and replaces the current car state.
- **Persistence and player state:** [Web/lamp-game.js](/home/michael/498/hackathon3/Web/lamp-game.js) provides JSON `save` and `load` helpers backed by namespaced browser `localStorage`; `save` returns false if storage fails, and `load` returns null for missing or malformed data. `main.js` saves the player’s `carLook`; on load it restores that look through `restyleCar`. It has no wallet, currency, or payment flow, as the design also states.
- **Existing activities and reset:** [Web/js/golf-play.js](/home/michael/498/hackathon3/Web/js/golf-play.js) provides a start/update/quit/dispose lifecycle, notices, a saved active round, and a separate best-score record. `main.js` constructs and updates golf and fishing, cancels both on Reset Game, and resets the player’s car and positions. Split screen is also managed there.
- **Design’s progress outline:** the spec assigns `timeTrials` its own versioned save key, separate from the player’s `carLook`. It requires reset to preserve wallet, ownership, and race records.

## 3. What changes the feature will introduce

The proposal adds a `TimeTrialProgress` store as the only writer of `timeTrials`. It will load and validate a versioned state containing integer cents, owned car kinds, and race records; invalid or unsupported data starts fresh with Sports owned and a zero balance. It records every completed run, including Unranked runs: `bestMs` tracks the fastest completed time, while `rank` tracks the highest medal earned. Bronze, Silver, and Gold pay $2, $3, and $4 total per race; promotions credit only the difference from that race’s prior payout. Purchases deduct cents and add ownership in one save. Failed saves must not update the displayed progress or claim a purchase or payout succeeded.

A new race data module will define five stable race IDs—`diag-stadium`, `union-kerrytown`, `main-gallup`, `lurie-union`, and `stadium-arb`—with names, ten endpoint coordinates and headings, and Gold/Silver/Bronze targets. Targets begin as `null` and display as TBD until calibrated.

New Time Trials and Shop controls and popovers will be added to the HUD, in the order Teleport / Time Trials / Shop / Map. Every race entry and result view will show all three target times. A race can be started from its start grid, with a 3–2–1 countdown and a timer beginning on GO. Timing uses `performance.now()` so the clock continues while the map is open or the page is backgrounded. Runs allow any route and finish when the car-center path crosses a gate at the finish anchor, in either direction. A dedicated finish marker will be added to the map without changing its GPS waypoint.

The design calls for cancellation without recording or payout on ordinary or map teleports, either endpoint teleport, leaving car mode, starting another activity, Reset Game, or disposal. Endpoint teleports use the shared teleport and camera-reset path, start no run, and select car mode. Time Trials are player 1 only and disabled in split screen.

The Shop will offer Coupe, Muscle, GT, and Roadster for 100 cents each, and Supercar for 200 cents. Buying checks race state and uses the shared progress store. Equipping is free and requires ownership, car mode, no active race, a stopped and grounded car, and no tumble, train, trailer, or machine state. It calls `restyleCar` with the model kind so the model-specific handling applies, then saves player state.

The planned new modules are `time-trial-progress.js`, `time-trial-data.js`, its browser console check, `time-trials.js`, and `car-shop.js`. The plan also changes `Web/index.html`, `Web/css/style.css`, `Web/js/city-map.js`, and `Web/js/main.js`, and divides the work into M1–M6.

## Ambiguities and details the document leaves open

- The exact ten race anchor coordinates and headings are not included. M1 is assigned to author them, and M2 may move them after testing. The document therefore explains the intended staging standard but does not identify final placements.
- The Gold, Silver, and Bronze times are intentionally unset in M1; actual values depend on route validation and calibration in M2.
- The data-validation rules are described broadly, but allowed field ranges, malformed-record normalization, and the exact constructor/adapter interface for the suggested in-memory check are not specified.
- The product data does not specify default paint and style values, even though equip calls `restyleCar({ kind, hex, style })`.
- `savePlayerState()` in `main.js` catches storage errors and exposes no success result. The design specifies what happens when a `timeTrials` save fails, but not what the Shop reports if persisting the equipped `carLook` fails.
- The design requires cancellation when fishing or another activity starts. `main.js` constructs `FishingPlay`, but the design does not specify its cancellation interface or reference its implementation file, so that integration detail is unknown.
