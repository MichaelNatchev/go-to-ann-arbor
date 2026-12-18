## 1. What the document is trying to accomplish

[docs/DESIGN.md](docs/DESIGN.md) is an implementation plan for [docs/SPEC.md](docs/SPEC.md). It proposes adding five free-route time trials and a car shop to the Ann Arbor game. Its scope says the current change is documentation only.

The feature would add race selection and endpoint teleports to the HUD, a countdown and timer, a finish gate and map marker, medal results, and fictional in-game cash. Players would earn cash for their best medal on each race, then spend it to unlock and equip modeled cars. Progress would persist locally, and resetting the game would preserve that progress.

The plan is also intended to guide implementation in six milestones, from progress storage and route calibration through UI, race behavior, payouts, and shop regression checks.

## 2. How the system currently works as it relates to this feature

- **HUD and teleporting:** [Web/index.html](Web/index.html) currently has Teleport and Map controls in the top-right toolbar, along with time-of-day and utility controls. Teleport destinations are defined in [Web/js/city-config.js](Web/js/city-config.js), and [Web/js/main.js](Web/js/main.js) handles their clicks. The shared `teleportTo` function teleports the active entity, resets controls and camera, and clears `mapSystem.waypoint`. Existing destinations include the Diag, Michigan Stadium, Michigan Union, Kerrytown, Gallup Park, Nichols Arboretum, and Main Street. The config has no Lurie Tower teleport location.

- **Map:** [Web/js/city-map.js](Web/js/city-map.js) owns the full map, minimap, and GPS waypoint. Its current waypoint is a separate route destination; the map code has no race finish marker. The spec reports that the mapped Lurie Tower place exists in `city-geodata.js` at approximately `(2655.9, −1372.4)`, while the city config lacks an authored teleport there. The config also documents Gallup’s authored teleport as the canoe livery and the Arb teleport as a point far from a named road. The spec says those are unsuitable as race finishes and calls for tested roadside anchors.

- **Modes, vehicle state, and saves:** [Web/js/main.js](Web/js/main.js) controls mode selection, player-state saving, reset, and frame updates. Player saves include the active mode, entity positions, and `carLook`. Reset Game can restore the starting Sports car and saves the player state; the shown reset path does not clear a separate time-trial progress key. [Web/lamp-game.js](Web/lamp-game.js) implements `save` and `load` with local storage and reports whether a save succeeded.

- **Golf lifecycle reference:** [Web/js/golf-play.js](Web/js/golf-play.js) provides the lifecycle the plan wants to reuse: it starts an activity, updates each frame, cancels through `quit`, cleans up on `dispose`, and displays notices. Its update exits play when the player changes from person mode or teleports away. `main.js` calls `golf.update(dt)` in the frame loop and disposes the golf system during shutdown.

- **Car models and handling:** [Web/js/cars.js](Web/js/cars.js) defines `BODY_SPECS` for all five proposed shop models: coupe, muscle, GT, roadster, and supercar. [Web/js/controllers.js](Web/js/controllers.js) keeps `CAR_HANDLING` private and applies the selected kind through `carDrive(kind)` when building a car. `restyleCar(look)` creates a fresh vehicle for that kind and assigns its state to the existing car while preserving position and heading. The shown code accepts more than the stopped-and-grounded conditions proposed for shop equipping, so the shop needs its own guard. The handling values support the spec’s supercar comparison: it has the highest top-speed and grip values among these five and the starter Sports car.

There is currently no wallet, time-trial progress store, race lifecycle, race result display, or shop flow in the referenced code.

## 3. What changes the feature will introduce

The design proposes new modules:

- `time-trial-progress.js` would be the sole writer for versioned `timeTrials` data: wallet cents, owned car kinds, and race records. It would provide `snapshot()`, `recordResult(...)`, `purchase(...)`, and `owns(...)`, and update visible state only after a successful save.
- `time-trial-data.js` would define five stable races, safe start and finish anchors, and Gold, Silver, and Bronze targets.
- `time-trials.js` would own the race menu, endpoint teleports, countdown, timer, finish detection, results, and cancellation.
- `car-shop.js` would define products and prices, handle purchases, and equip owned cars through the controller manager.

`main.js` would create one shared progress instance and connect these modules to mode changes, notices, teleporting, car restyling, frame updates, and disposal. The HUD would be reordered to Teleport / Time Trials / Shop / Map, with popovers for races and the shop. Each race entry and result would show all three targets; unset targets would display as `TBD`.

The race rules in the spec allow any route and impose no checkpoints or wrong-way penalty. A run starts with the player in a car, begins timing on GO, and finishes when the car crosses a world gate. Teleporting, leaving the car, or starting another activity cancels an unfinished run without a record or payout. Bronze, Silver, and Gold pay $2, $3, and $4 total per race respectively; a promotion pays only the difference. The starter `sports` car is owned, begins with a $0 balance, and the five other models cost $1 each except the $2 supercar. Buying permanently unlocks a model; equipping it is free, requires ownership, and should be disabled during a race and unless the car is stopped and grounded.

### Ambiguities and implementation details the documents leave open

- The race IDs and names are specified, but the exact ten safe anchor coordinates and headings are not. The plan explicitly defers those to M1 route calibration; target times are also unset until someone drives each route. Therefore the plan describes what data must be supplied, but does not yet provide implementable coordinates or target values.
- It is unclear whether a race-section endpoint teleport during an active run should cancel that run. The spec says teleporting cancels an unfinished run; the design also says endpoint teleports never change race phase or progress. Those instructions need a defined precedence.
- The shared `teleportTo` path currently clears the GPS waypoint. The design says the race finish marker must not set or overwrite that waypoint and also says endpoint teleports should use the shared path. It does not clarify whether an existing waypoint should be preserved during a race teleport.
- The finish-gate crossing rule does not define the gate’s dimensions, crossing direction, or how the between-frame test treats a fast car passing through it.
- The proposed public methods are listed, but constructor arguments and exact callback contracts for `TimeTrials` and `CarShop` are not. The plan says `main.js` will connect the dependencies without specifying their interfaces.
- “Stopped and grounded” is not translated into precise controller-state checks, and the requested target-time display format is not defined. The test plan asks for a format check but does not provide one.
- The progress data’s broad fallback behavior is specified, but validation rules for individual malformed fields, unknown car kinds, or version mismatches are not.
