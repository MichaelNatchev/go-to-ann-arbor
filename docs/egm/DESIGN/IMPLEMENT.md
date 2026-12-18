# IMPLEMENT: DESIGN

feature: DESIGN
design_doc_path: docs/DESIGN.md
goldfish_path: docs/egm/DESIGN/GOLDFISH.md
goldfish_round_used: 5
human_review_gate: passed
start_date: 2026-12-18
status: complete
end_date: 2026-12-18
next_step: /mean-review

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
