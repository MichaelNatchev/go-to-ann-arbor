# IMPLEMENT: DESIGN

feature: DESIGN
design_doc_path: docs/DESIGN.md
goldfish_path: docs/egm/DESIGN/GOLDFISH.md
goldfish_round_used: 5
human_review_gate: passed
start_date: 2026-12-18
status: complete
end_date: 2026-12-18
next_step: awaiting the Time Trials PR number

M1 build order: author the stable race and endpoint data first, then implement `TimeTrialProgress` against those IDs, then add the in-memory browser console check. No HUD, race lifecycle, or `main.js` wiring is part of this milestone.

## Files touched

| path | change | status |
|---|---|---|
| `Web/js/time-trial-data.js` | Five race definitions, eight shared endpoint anchors, and null target placeholders. | done |
| `Web/js/time-trial-progress.js` | Versioned progress load/validation, purchase, payout settlement, and snapshot API. | done |
| `Web/js/time-trial-progress.check.js` | Manually invoked browser console check using an in-memory adapter. | done |
| `docs/DESIGN.md` | M1 implementation scope, data/store contracts, and verification details. | done |
| `docs/SPEC.md` | M1 scope, target calibration milestone, and approved persistence decisions. | done |
| `docs/egm/DESIGN/GOLDFISH.md` | Goldfish rounds and M1 readiness record. | done |

## Drift

No unresolved drift. Review clarifications were recorded in the design/spec before the gate passed.

## Verification

- step: Confirm the approved design is ready for M1 implementation.
- command: `python3 /home/michael/498/hackathon3/.agents/skills/egm-implement/scripts/check_gate.py docs/DESIGN.md`
- result: pass
- notes: Latest Goldfish round is 5 with `readiness: ready`; human review gate is `passed`.
- step: Check syntax of all M1 modules.
- command: `node --experimental-default-type=module --check Web/js/time-trial-data.js` (also run for `Web/js/time-trial-progress.js` and `Web/js/time-trial-progress.check.js`)
- result: pass
- notes: All three modules parsed successfully.
- step: Run the M1 progress and race-data console check with isolated in-memory storage.
- command: `node --experimental-default-type=module -e 'const store = new Map(); globalThis.window = new EventTarget(); Object.assign(window, { setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame: (fn) => setTimeout(() => fn(performance.now()), 16), cancelAnimationFrame: clearTimeout }); globalThis.document = new EventTarget(); Object.assign(document, { body: null, documentElement: { style: {} } }); Object.defineProperty(globalThis, "navigator", { configurable: true, value: { maxTouchPoints: 0, getGamepads: () => [] } }); globalThis.localStorage = { getItem(key) { return store.get(key) ?? null; }, setItem(key, value) { store.set(key, value); }, removeItem(key) { store.delete(key); } }; const { runTimeTrialProgressCheck } = await import("./Web/js/time-trial-progress.check.js"); console.log(runTimeTrialProgressCheck());'`
- result: pass
- notes: `TimeTrialProgress check passed (13 checks).` This exercises the exported browser check without touching the real progress save.
- step: Check whitespace errors.
- command: `git diff --check`
- result: pass
- notes: No whitespace errors reported.

## M2 implementation

M1 is complete and pushed. M2 is limited to HUD menus, Shop purchase/equip, split-screen availability, and endpoint teleports. The user settled the M2 UI details and explicitly requested no further Goldfish rounds; this milestone records those decisions in the design and spec without running a review round. The Race action remains disabled, and no race lifecycle or timing logic is added.

### Files touched

| path | change | status |
|---|---|---|
| `docs/DESIGN.md` | Record approved M2 behavior and clarify the modules' M2 boundary. | done |
| `docs/SPEC.md` | Mark M2 as the active handoff and record menu values, Shop ordering, and split-screen behavior. | done |
| `Web/index.html` | Add Time Trials and Shop toolbar actions and popovers in the approved order. | done |
| `Web/css/style.css` | Style race entries, targets, Shop cards, and split-screen visibility. | done |
| `Web/js/time-trials.js` | Render race records/targets and teleport to race endpoints in car mode. | done |
| `Web/js/car-shop.js` | Render wallet/products and connect purchase/equip to progress/controller APIs. | done |
| `Web/js/main.js` | Share progress between menus, wire common teleport/restyle/save paths, and disable menus for split screen. | done |

### Drift

No unresolved drift. The user supplied the M2 UI choices and authorized implementation; no additional design review round was requested.

### Verification

- step: Check syntax for M2 JavaScript modules and application wiring.
- command: `node --experimental-default-type=module --check Web/js/main.js && node --experimental-default-type=module --check Web/js/time-trials.js && node --experimental-default-type=module --check Web/js/car-shop.js`
- result: pass
- notes: All changed JavaScript parsed successfully.
- step: Check whitespace errors.
- command: `git diff --check`
- result: pass
- notes: No whitespace errors reported.
- step: Browser smoke check for menu layout, split-screen state, and endpoint landing positions/headings.
- command: Manual browser checklist supplied in the implementation handoff.
- result: partial
- notes: No browser automation tool is available in this session, so the requested in-browser checks remain for a person running the game.

## Race implementation (M3–M4)

Completed the Race step requested on 2026-12-18: a working Race action, car teleport to the grid, 3–2–1/GO countdown with input locked until GO, monotonic HUD clock, finish gate and crossing detection, dedicated minimap marker, and cancellation on teleport, leaving car mode, golf, fishing, reset, and split screen. This step does not yet settle results or award progress; that is the next Results step.

### Files touched

| path | change | status |
|---|---|---|
| `Web/js/time-trials.js` | Race action, countdown/timer, finish gate and segment crossing, cancellation, and cleanup. | done |
| `Web/js/city-map.js` | Dedicated minimap finish marker, separate from GPS waypoint state. | done |
| `Web/js/main.js` | Wire race lifecycle to common teleport/mode/activity paths and update it after car physics. | done |
| `Web/index.html` | Add countdown and race timer HUD. | done |
| `Web/css/style.css` | Style countdown and race timer HUD. | done |
| `docs/DESIGN.md` | Record the expanded implementation scope and target approach. | done |
| `docs/SPEC.md` | Mark Race as implemented and enabled while idle. | done |

### Verification

- No test commands run in this step, per the user's request. Run the existing headless browser script once after all four steps, in errors-only mode.

## Results implementation (M5 results)

Race completion now ranks the elapsed time, records it through `TimeTrialProgress.recordResult`, and displays the run time, medal, all targets, cash credited, current balance, and best-time status. Missing targets leave the race Unranked. Failed saves show no cash credited and leave the displayed balance at the last saved value.

### Files touched

| path | change | status |
|---|---|---|
| `Web/js/time-trials.js` | Rank finished runs, settle through the shared progress store, and render save-safe results. | done |
| `Web/index.html` | Add the race results region to the Time Trials popover. | done |
| `Web/css/style.css` | Style medal, target, cash, and balance results. | done |
| `docs/DESIGN.md` | Track current M5 Results status. | done |
| `docs/SPEC.md` | Track current feature status. | done |

### Verification

- No test commands run in this step. The single errors-only headless run remains deferred until Targets and Shop are complete.

## Targets implementation (M5 calibration)

Populated all five races with positive integer targets from the directed shortest road-network length between their authored anchors. Gold and Silver use 18 m/s and 14 m/s; Bronze uses 9 m/s to give the starter Sports car margin. Lengths use the same road graph and staging offsets as the minimap route.

### Files touched

| path | change | status |
|---|---|---|
| `Web/js/time-trial-data.js` | Derive Gold/Silver/Bronze milliseconds from each route length. | done |
| `docs/DESIGN.md` | Record the route-derived target approach and M5 status. | done |
| `docs/SPEC.md` | Record calibrated route lengths and target times. | done |

### Verification

- No test commands run in this step. The single errors-only headless run remains deferred until Shop is complete.

## Shop implementation (M6)

The existing Shop implementation satisfies the M6 purchase and equip paths. `CarShop.buy` blocks purchases during a race and delegates wallet deduction plus ownership to the shared `TimeTrialProgress.purchase`; rendering reads the shared balance and ownership. `CarShop.equip` requires ownership, car mode, a stopped grounded car, no race, and no train, trailer, rig, or machine state, then calls `restyleCar` with the purchased kind while preserving paint and style, and saves the existing player `carLook`. `main.js` supplies the same progress object used by race results and passes the race-active guard. Reset Game resets the player state without clearing the separate `timeTrials` save. No additional product code change was needed for M6.

The requested final browser check is errors-only. `tools/test-m2-browser.mjs` supports `M2_ERRORS_ONLY=1`, which loads the game, waits for initialization, reports page and console errors, and skips outdated M2 assertions and screenshots.

### Drift

- date: 2026-12-18
- type: verification-scope clarification
- description: The one-shot errors-only browser run needed a mode in `tools/test-m2-browser.mjs`, which was not listed among the product implementation files.
- proposed resolution: Add an opt-in test-harness mode under `tools/` for the user's requested final check; it does not change game behavior.
- status: resolved by user instruction and logged in the M6 verification scope.

### Files touched

| path | change | status |
|---|---|---|
| `tools/test-m2-browser.mjs` | Add the opt-in errors-only headless browser mode. | done |
| `docs/DESIGN.md` | Mark M6 complete and describe the requested verification scope. | done |
| `docs/SPEC.md` | Mark M1–M6 complete. | done |
| `docs/egm/DESIGN/IMPLEMENT.md` | Record M6 review and the verification-scope clarification. | done |

### Verification

- step: Run the existing headless browser script once in errors-only mode.
- command: `M2_ERRORS_ONLY=1 node tools/test-m2-browser.mjs`
- result: pass
- notes: The sandbox's first launch was blocked before Chromium startup by loopback bind permission. The approved rerun loaded the game once and reported `pageErrors: []`; no full M2 assertions or screenshots ran. Broader M6 gameplay regression checks were not run under the user's requested errors-only limit.
