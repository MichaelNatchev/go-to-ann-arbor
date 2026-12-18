---
slug: DESIGN
scope: feature/time-trials versus main, plus README.md and APP.md guide changes
design_doc_path: docs/DESIGN.md
date_opened: 2026-12-18
---

# MEAN-REVIEW: DESIGN

Punch lists from /mean-review, one pass per run, newest last. Earlier passes
are never rewritten.

---

## Pass 1: 2026-12-18

- **scope:** 34 files (32 branch files plus README.md and APP.md), 2,280 insertions and 7 deletions, on `feature/time-trials`; full relevant files and the design and implementation ledgers reviewed.
- **counts:** 1 correctness, 1 readability, 0 nit; 1 finding had enforced-scan evidence. The scan reported 191 raw heuristics; the remaining flags were non-bug comment, naming, or function-length findings and were not fixed under the requested scope.

1. [correctness] `Web/js/city-map.js:1713` The finish marker used its raw map coordinates, which put a finish kilometers away outside the minimap canvas and left it invisible for most of the race. Fix: clamp distant targets to the radar edge and point the marker toward the finish.
2. [readability][enforced] `Web/js/time-trials.js:1` The 434-line class mixes the race state machine, finish detection, settlement, and DOM rendering; the enforced scan also flags its 74-line `render()` and the lack of explanatory comments across the state transitions. Fix: document the phase invariants and separate race rendering from lifecycle transitions.

### Pass 1 disposition: 2026-12-18

- Fixed finding 1 by clamping an offscreen finish to the minimap edge and drawing a directional arrow; the normal in-range marker remains a diamond.
- Left finding 2 unchanged because the user requested fixes for real bugs only; it is a readability concern, not a correctness bug.
- No second pass was run, per the user's one-pass request.
