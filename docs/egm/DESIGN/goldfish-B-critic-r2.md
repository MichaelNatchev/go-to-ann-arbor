# Critique

**NOT READY to implement as written.** The document describes the intended features, but leaves several contracts and sequencing decisions unresolved. Some requirements also conflict with the existing code paths the design names.

## Blocking gaps and conflicts

1. **Target calibration is scheduled before the game can time a race.** M2 requires route validation and target calibration; M3 adds the race clock, and M4 adds finish detection. No M2 feature measures a completed run. The document needs to move calibration until a playable timed route exists, or specify a separate, reproducible timing method. See `docs/DESIGN.md` M2–M5 and `docs/SPEC.md`.

2. **The progress store’s purchase contract is incomplete.** `purchase(kind)` must distinguish unknown product, already owned, insufficient funds, and save failure so Shop can show the correct outcome. Its return value is unspecified. The proposed-file table assigns product prices to `CarShop`, but `TimeTrialProgress.purchase(kind)` also needs an authoritative price to validate and deduct. The design does not identify a shared product catalog or say which component owns the canonical price and product data.

3. **The save/load test adapter has no defined injection point.** The design calls for an in-memory adapter, while the progress store is described as using the existing save/load API. It gives no constructor options or adapter interface for replacing that API. Without an injection contract, the proposed console check either touches real browser storage or cannot exercise the store as specified.

4. **The persisted-data validation rules are too vague to implement consistently.** “Invalid or corrupted” data starts fresh, but the design does not define acceptable values or invariants for wallet cents, owned car kinds, race IDs, `bestMs`, ranks, or `paidCents`. It also does not define how to handle valid JSON with only some fields malformed, unknown race records, or inconsistent combinations such as a Bronze saved rank with 400 cents already paid. The version field alone is not a validation spec.

5. **Snapshots have no ownership or mutability contract.** Both `TimeTrials` and `CarShop` share one progress instance, and the UI reads `snapshot()`. The design does not say whether it returns a defensive copy or internal state. If it exposes the live object, either UI consumer can mutate authoritative progress without a save.

6. **Failed equip persistence can be presented as success.** The design says `equip()` calls `restyleCar()` and `savePlayerState()`, but the existing `savePlayerState()` ignores the boolean result from `save('player', ...)`, catches errors, and returns no status. The Shop therefore cannot know that `carLook` failed to persist or accurately tell the player what happened.

7. **The equip predicate does not actually guarantee a stopped car.** It says speed “below 0.1 m/s,” without requiring absolute speed. Reverse speed is negative in the current game, so a direct comparison accepts a car reversing quickly. The predicate also omits lateral velocity (`vx`/`vz`), which can be nonzero while longitudinal `speed` is near zero. It excludes train, trailer, and machine state, but not the existing `rig` and `special` states.

8. **The equipped product’s paint data is missing.** `equip(kind)` calls `restyleCar({ kind, hex, style })`, but neither `equip(kind)` nor the listed product data says where `hex` and `style` come from. Define a fixed look per product or a paint-selection interface, including defaults.

## Race lifecycle and geometry

9. **Race start and repeated-start behavior are underspecified.** The product spec says Race puts the player at the start before the countdown, but the public `start(raceId)` contract does not say whether it teleports to the start, assumes the player is already there, or rejects an unsafe starting state. It also does not define what happens if `start()` is called twice, or another race is started during a countdown or run.

10. **The finish gate lacks dimensions and implementation ownership.** Race data defines endpoint anchors and headings, but the gate also needs a finite width and height. “Road’s drivable width” and “tall enough to cover the car” do not say how to determine either. The design assigns the 2D marker to `city-map.js` but does not say which component creates and owns the world gate.

11. **Finish-check timing relative to vehicle updates is unspecified.** `crossedFinish(previous, current)` needs positions on opposite sides of the vehicle simulation step. The design says to connect `TimeTrials.update(dt)` to the main frame, but not whether it runs before or after `ControllerManager.update(dt)`, or how it captures the prior position. The current frame updates activity systems before the controller manager. Choose the ordering and state how teleports/restyles reset the crossing sample so stale positions cannot produce a finish.

12. **Null targets have no race behavior.** Targets are deliberately `null` before calibration and the UI must show TBD, but `rankFor()` has no specified behavior when one or more targets are unset. Decide whether racing that route is disabled, allowed without scoring, or treated as Unranked. Also specify how target values are rounded and how raw fractional `performance.now()` times are compared with millisecond targets.

13. **Calibration conditions are not reproducible.** “Bronze must be achievable in the starter Sports car” has no procedure or conditions. The doc does not say whether calibration assumes live traffic, weather, police, time of day, collisions, or a particular route through a race’s explicitly free route.

14. **The actual endpoint anchors are absent.** The route table gives approximate place-to-road distances, but not the ten coordinates, headings, or gate placements. M1 assigns the implementation to author them, so a fresh reader cannot verify that the proposed routes are safe or that the finish gate is reachable. In particular, the document notes the Arb arrival is over 300 m from a named road and Lurie has no authored teleport location, yet leaves their final approaches to later implementation.

## Integration and edge cases

15. **Cancellation coverage is not mapped to actual entry points.** “Wire cancellation at the shared teleport and mode/activity entry points” does not identify all the relevant paths. The existing main file has a shared `teleportTo`, map teleport callbacks, mode changes made through both `selectMode` and `ControllerManager`, direct `setMode` calls in Reset Game, and golf/fishing starts through `getInOrOut()`. A hook only on the UI mode buttons or normal teleport buttons will miss programmatic paths.

16. **Split screen can turn on during a race.** Time Trials are disabled while split screen is active, but the existing game lets a connected controller toggle split screen at any time. The design does not say whether an active race is cancelled, paused, or allowed to continue when split screen turns on.

17. **Countdown input blocking does not cover input sources or held controls.** “Disable car input” does not say how keyboard, gamepad, and touch input are blocked, or whether a throttle held before the countdown is still applied on GO.

18. **A finished or active run’s UI transitions are missing.** The design names `openMenu()`, `showRace()`, `start()`, `cancel()`, and `finish()`, but does not define navigation among race list, selected race, countdown, results, and retry. There is no specified manual cancel action, no answer for how a player dismisses results, and no empty-state display for a race with no record or a fastest Unranked time but no medal.

19. **Save-failure tests do not cover the whole state transition.** The plan checks that a failed result save leaves the displayed balance and ownership unchanged, but not that `bestMs`, rank, and `paidCents` remain unchanged. It also does not test failed `carLook` persistence, repeated start/finish calls, or cleanup after cancellation/disposal.

20. **The milestone plan leaves UI decisions open while presenting UI files as specified.** It says to “settle UI details” in M2 but gives no result dismissal, retry, manual cancellation, accessibility announcements, or unavailable-action behavior. The CSS responsibility mentions touch and small screens, but the test plan does not verify the new flows there or with keyboard/gamepad navigation. These are explicit pending decisions, not implementation details an agent can derive from the named files.
