## Blocking ambiguities and contradictions

1. **Endpoint teleports have conflicting race behavior.** The SPEC says any teleport cancels an unfinished run (SPEC §HUD and race flow, line 9). DESIGN says endpoint teleports never change race phase or progress (DESIGN line 58). If a player uses “Teleport to finish” during a race, should that cancel the run, leave the timer running at the new location, or finish the run? That choice also affects whether teleporting can trigger the finish gate or produce a payout. Define an explicit rule and test it during an active race.

2. **The race data needed to implement the feature is not specified.** There are five route names, but only one sample race ID (`diag-stadium`). The exact IDs for the other four races, all ten endpoint coordinates and headings, grid placement, finish gate placement, and calibrated times are absent. The proposed data file is expected to contain these values, while M1 is expected to discover them by driving (DESIGN lines 28, 64). The document cannot yet serve as a complete implementation specification, and there is no documented repeatable method for choosing Gold, Silver, and Bronze times from those drives.

3. **The free-route rule makes one-route calibration unreliable.** The SPEC permits any route, with no checkpoints or wrong-way penalty (SPEC line 9), but says to set targets from drives of each route (SPEC line 29). It does not say whether those target runs should follow roads, whether cutting across lawns and parks is allowed, or whether the targets should be calibrated against the fastest valid path. A target based on one road route may be too easy or impossible to match when players can use a shorter path or approach the finish from any direction.

4. **Finish-gate behavior is underspecified.** `crossedFinish(previous, current)` has no defined gate geometry, dimensions, orientation, valid approach direction, height, or rule for what part of the car must cross. “Accept any route” does not settle whether reverse crossings count. There is also no rule for arming the gate: it must not complete a race during countdown, on the first frame after starting, or because teleporting moved the car across it. Specify those cases and define how the crossing test handles a fast car moving farther than the gate width between frames.

5. **The start sequence does not say whether the car can move before GO.** It specifies a countdown and timing from GO, but does not say whether throttle and steering are disabled during the countdown, whether an early launch is allowed, or how the starting position is recorded. Without that rule, a player can move during the countdown and gain time before the clock starts.

## Lifecycle and timing gaps

6. **Cancellation is not mapped to the game's existing activity and mode changes.** The SPEC cancels on leaving the car or starting another activity (line 9), but the DESIGN does not identify the events or hooks that enforce this. `main.js` has mode changes, teleport paths, reset behavior, golf and fishing activities, and vehicle interactions; the plan only says to connect “mode” and use the golf lifecycle. Specify cancellation for mode switches, knockouts or other automatic exits from the car, golf/fishing starts, reset, ordinary Teleport and map Teleport. Also say what happens when the race object is disposed during a live code reload.

7. **The proposed timer input is ambiguous and can produce bad times.** `TimeTrials.update(dt)` does not define what `dt` measures. In `main.js`, the simulation step is capped at 50 ms, while a separate `rawDt` measures actual elapsed wall time. If race time accumulates the capped simulation `dt`, it will run slow on low frame rates. Define the clock source and whether tab suspension, map open, and backgrounding pause or continue a run.

8. **The interaction between race controls and the existing GPS waypoint is unclear.** The map-marker requirement says not to overwrite GPS routing, but the shared `teleportTo` path clears `mapSystem.waypoint`. State whether starting a race or using a race endpoint should clear an existing GPS waypoint. The finish marker should also have a defined visibility and clearing lifecycle across race start, finish, cancellation, map open/close, and disposal.

9. **The golf lifecycle is only named as a reference.** The referenced golf code has its own persisted round and resume behavior. The design does not say which lifecycle rules to reuse, whether unfinished races are ever persisted, or how reload and visibility changes affect them. Define whether reload cancels without a record and whether reopening the app begins a fresh attempt.

## Progress, payouts, and Shop

10. **Completed Unranked runs have no record policy.** The SPEC says Unranked runs earn no cash, and only says cancelled runs end “without a record.” It says to record results for completed ranked runs (SPEC line 43). It never decides whether a completed Unranked time updates `bestMs`, appears as a personal best, or is omitted entirely. The result screen's “whether it set a new best” depends on this decision.

11. **“New best” needs a precise meaning.** The design stores best time and rank but does not say whether “new best” means a faster time, a newly achieved medal, or both. Same-rank faster times explicitly update the best time without paying, but result copy and race-list “best rank” can diverge. Define which record is shown and updated for ranked and Unranked attempts.

12. **Validation and corruption recovery are too vague.** “Normalize malformed data” does not define how to handle unsupported versions, invalid or negative cents/times, unknown race IDs or car kinds, duplicate ownership entries, impossible rank/payout combinations, or records whose credited payouts do not reconcile with the wallet. Decide whether recovery discards the entire value or repairs individual fields, and specify migration behavior for future versions.

13. **The payment authority is split across components.** `TimeTrials` has `payoutFor(rank)`, while `TimeTrialProgress.recordResult` is the only writer and is expected to validate and settle payouts. The call contract passes a rank's total payout from the caller. Specify which layer owns the authoritative rank-to-payout schedule and how the store rejects inconsistent or stale caller values.

14. **The “atomic” purchase guarantee is only defined for one save call.** The existing save API returns failure, but read/compute/write is not a transaction across browser tabs. Two open tabs can each spend the same in-memory balance and overwrite each other. Either define progress as single-tab local state or specify how cross-tab conflicts are detected and handled.

15. **Purchase restrictions during races are missing from the CarShop contract.** The SPEC disables purchases and equips during a race (line 37), but `CarShop.buy(kind)` only says it calls `TimeTrialProgress.purchase`; only `equip` is specified to check race state (DESIGN line 60). Enforce the purchase restriction in the operation itself and test it, not just by disabling UI controls.

16. **Save failure feedback is incomplete.** The progress store must not update the displayed balance or mark a purchase/payout as credited if saving fails, but the result UI is still required to show cash earned and updated balance. State exactly what the player sees after a completed race or attempted purchase when storage fails, and whether retry is possible.

17. **Shop presentation data is not defined.** The SPEC requires a short handling description for each car, but neither document supplies those descriptions or explains how they map to actual handling values. Product paint and style values passed to `restyleCar({ kind, hex, style })` are also unspecified. The existing model kind for `coupe` is presented elsewhere as a “Hot Hatch,” so the Shop's “Coupe” label should be reconciled with the existing car name.

18. **Stopped and grounded need operational thresholds.** The design says to check stopped/grounded state, but does not define speed tolerance or handling of tumbling, airborne, train, trailer, or machine states. The test plan checks stopped-only equip but not grounded equip. Define the predicate used by both the UI and `equip()` so floating-point residual velocity or unusual car states cannot make behavior inconsistent.

## UI and integration omissions

19. **The screens lack navigation and dismissal behavior.** The plan lists `openMenu()`, `showRace()`, and Shop methods, but does not define how to return from a race detail or result view to the race list, close a result, or handle Escape/light-dismiss while a run is active. It also does not say which controls are disabled in each phase.

20. **Accessibility and small-screen behavior are not specified beyond styling.** The SPEC requires dense race cards, three targets, a timer, results, balance, and Shop cards in popovers, but does not set scrolling, focus behavior, keyboard navigation, screen-reader labels, or viewport-height handling. These screens can overflow on a phone even if CSS is described generally as supporting touch and small screens.

21. **Split-screen behavior is unknown.** `main.js` supports a second controller and second player, but the design constructs one `TimeTrialProgress` and wires one `ControllerManager` into the new systems. It never says whether Time Trials and Shop are P1-only, whether P2 can start a race, or whether both players share a wallet and records.

22. **The player-facing failure and status states are missing.** There are no defined messages for insufficient funds, already-owned cars, failed persistence, invalid race data, or attempts to race while in an incompatible vehicle/activity. The methods' return values and error behavior are unspecified, making it unclear how the UI should respond.

## Test-plan gaps

23. **Several stated requirements have no matching test.** Add cases for purchase rejection during a race, grounded-only equip, countdown input behavior, race cancellation on each mode/activity/reset/teleport path, active-run endpoint teleport behavior, reload/disposal during a run, and Unranked record handling.

24. **Gate tests do not cover the risky crossing cases.** The plan tests target equality and teleport actions, but not reverse crossing, approaching from the side, crossing during countdown, teleporting across the gate, high-speed frame skips, or repeated crossings. These are central to a finish detector based on previous/current positions.

25. **Calibration tests do not validate the open-route premise.** The SPEC says Bronze is tested with the starter Sports car, but does not test whether targets remain meaningful for shortcuts, alternate approaches, other purchasable cars, low frame rates, or backgrounded tabs.

26. **The test plan omits data-validation and migration cases.** It does not test unsupported save versions, partial corruption, invalid records, duplicate cars, wallet/payout inconsistencies, or simultaneous tabs despite making persistence and atomicity core requirements.
