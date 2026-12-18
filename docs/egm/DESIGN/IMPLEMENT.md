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
