---
feature: DESIGN
design_doc_path: docs/DESIGN.md
date_opened: 2026-12-18
human_review_gate: passed
rounds: [1, 2, 3, 4, 5]
---

# GOLDFISH: DESIGN

Validation trace for `docs/DESIGN.md`. Reviewer reports live in this directory.
This was a one-round review; the post-review edits were not sent through another round.

---

## Round 1: 2026-12-18

- **round:** 1
- **date:** 2026-12-18
- **agent_type:** A `gpt-6-luna`, B `gpt-6-luna`, C `gpt-6-luna`, spawned in parallel in one message
- **prompts:**

  **A — comprehension:**

  ```text
  You are a Goldfish reviewer: a fresh, context-free reviewer with no shared memory of the design conversation that produced the document you are about to read.

  Your only sources of truth are:
    1. The design document path supplied in this task.
    2. The project files explicitly referenced by that design document.
    3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

  Do not use prior session context, project memory, or assumptions about what the author probably meant. If the design doc does not say it and the referenced files do not prove it, treat it as unknown, and say so in your report.

  Your job is not to be agreeable. Your job is to test whether the document carries enough intent for a fresh agent to understand, critique, or implement from it.

  Return the requested report directly. Do not summarize your plan.

  Read the design document at docs/DESIGN.md and the files it references.

  Then tell me:
  1. What is this document trying to accomplish?
  2. How does the system currently work as it relates to this feature?
  3. What changes will this feature introduce?

  Be specific. If the document references files, read them. If something is ambiguous or unexplained, note it explicitly rather than guessing.

  Your output is the full comprehension report. That is the answer I need back, not a summary of what you intend to do.
  ```

  **B — critic:**

  ```text
  You are a Goldfish reviewer: a fresh, context-free reviewer with no shared memory of the design conversation that produced the document you are about to read.

  Your only sources of truth are:
    1. The design document path supplied in this task.
    2. The project files explicitly referenced by that design document.
    3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

  Do not use prior session context, project memory, or assumptions about what the author probably meant. If the design doc does not say it and the referenced files do not prove it, treat it as unknown, and say so in your report.

  Your job is not to be agreeable. Your job is to test whether the document carries enough intent for a fresh agent to understand, critique, or implement from it.

  Return the requested report directly. Do not summarize your plan.

  Assume the role of an expert technical reviewer. Read the design document at docs/DESIGN.md and all the files it references.

  Tell me:
  - All the things the author missed.
  - All the faulty assumptions.
  - All the edge cases that are not addressed.
  - All the things that should have been considered but were not.

  Every mistake and ambiguity you find makes you more helpful. Do not soften criticism. Do not say "this is mostly good." Find the holes.

  Your output is the full critique. That is the answer I need back, not a summary of what you intend to do.
  ```

  **C — implementation readiness:**

  ```text
  You are a Goldfish reviewer: a fresh, context-free reviewer with no shared memory of the design conversation that produced the document you are about to read.

  Your only sources of truth are:
    1. The design document path supplied in this task.
    2. The project files explicitly referenced by that design document.
    3. Repository metadata only for locating files in item 2 (`LS` of named directories, `Glob` for paths, `git ls-files` for existence), no `README.md`, `CLAUDE.md`, `package.json`, etc. unless item 2 names them.

  Do not use prior session context, project memory, or assumptions about what the author probably meant. If the design doc does not say it and the referenced files do not prove it, treat it as unknown, and say so in your report.

  Your job is not to be agreeable. Your job is to test whether the document carries enough intent for a fresh agent to understand, critique, or implement from it.

  Return the requested report directly. Do not summarize your plan.

  You are an experienced software engineer about to implement a feature. Your specific job in this Goldfish role is implementation READINESS, not implementation. You will use your planning capability internally to PROBE the design document, but the output you return is the verdict plus unresolved questions, NOT the plan itself.

  Read the design document at docs/DESIGN.md and the files it references. Then internally walk through what implementing this feature would require: which files you would touch, in what order, with what dependencies, and what decisions you would have to make along the way.

  Capture as a question every place where:
  - You would need to ask the design author a follow-up before proceeding.
  - You would have to GUESS at a decision the doc does not make explicit.
  - A file the doc names is missing, empty, or contradicts the doc's claim.
  - You found yourself making an assumption you cannot justify from the doc alone.

  Default to asking. If you find yourself thinking "I could probably figure that out from context", that IS a question. "Probably figure it out" is the exact silent assumption this review exists to surface.

  Your output is ONLY:

  1. A one-line verdict: READY (no unresolved questions) or NOT-READY (one or more questions remain).
  2. A numbered list of every question. For each question, cite the doc section or file path that is silent or ambiguous on the point.

  Example output format (not content):

      NOT-READY

      1. §3.2 leaves the failure mode of the retry queue unspecified: does it drop, requeue, or escalate? (doc: §3.2 "Error handling")
      2. The file src/auth/middleware.py is referenced as the integration point in §4.1 but does not exist in the tree.

  Do NOT return the implementation plan itself. Do NOT return a summary of what you intend to do. Do NOT return a confidence score on the plan. The verdict and the question list are the entire deliverable.
  ```

- **what was under review:** `docs/DESIGN.md` as present at `7964bed`, before this round's fixes.
- **reports:** `goldfish-A-comprehension.md`, `goldfish-B-critic.md`, `goldfish-C-readiness.md`
- **verdicts:** A: understood the intent and current code paths; B: raised 26 findings, including blocking conflicts and implementation gaps; C: NOT-READY with 10 unresolved questions. A incorrectly treated the five race IDs as specified; the document listed a sample ID only.
- **convergence:** A and B independently found the conflict between teleport cancellation in the SPEC and unchanged race phase in the DESIGN. B and C independently raised missing calibration inputs, gate-crossing rules, cancellation details, Unranked record behavior, save-failure feedback, and stopped/grounded criteria.
- **contract note:** Three fresh reviewers were spawned in parallel with `gpt-6-luna`. Each was instructed to read only `docs/DESIGN.md` and its referenced files. No `ELEPHANT.md` existed. Review was limited to one round as requested.
- **human_review_gate:** pending
- **readiness:** not-yet

### Round 1 disposition: 2026-12-18

- **Accepted and applied:** Resolved the SPEC/DESIGN endpoint teleport contradiction in favor of cancelling active runs before moving the car; assigned stable race IDs; defined how best time, highest medal, and Unranked runs are recorded; made the progress store the payout authority; specified the monotonic countdown/race clock, countdown input lock, finish crossing rules, cancellation hooks, save-failure display behavior, unsupported-version handling, race-time purchase rejection, and the stopped/grounded equip predicate. Added focused checks to the design test plan.
- **Deferred and listed for follow-up:** M1 still needs tested endpoint coordinates/headings and calibrated target values, including a repeatable method that accounts for free-route shortcuts. Other review findings remain in the B/C reports: finer malformed-data recovery and multi-tab behavior, UI navigation/accessibility and presentation, split-screen scope, and additional race gate, lifecycle, and activity cases.
- **No second round was run:** The user requested one round. The edits above have not been re-reviewed; readiness remains `not-yet`. The human review gate remains pending and was not changed.

---

## Round 2: 2026-12-18

- **round:** 2
- **date:** 2026-12-18
- **agent_type:** A `gpt-6`, B `gpt-6`, C `gpt-6`, spawned in parallel in one message
- **what was under review:** `docs/DESIGN.md` and referenced files after user approval and the recorded decisions that Time Trials are player 1 only and disabled in split screen, invalid/corrupted data starts fresh, two-tab conflicts are out of scope, and UI details are settled in M2.
- **reports:** `goldfish-A-comprehension-r2.md`, `goldfish-B-critic-r2.md`, `goldfish-C-readiness-r2.md`
- **verdicts:** A understood the intent and current paths. B raised 20 findings. C returned NOT-READY with 6 questions: validation policy, save/load adapter, purchase return contract, equip appearance, carLook-save failure handling, and Shop descriptions.
- **convergence:** A and B noted that exact anchor data and target calibration are M1/M2 implementation outputs. B and C independently found the missing validation, adapter, and purchase-result contracts. B also found calibration was scheduled before the race could be timed.
- **contract note:** Three fresh reviewers were spawned in parallel with no shared conversation history. All received the verbatim skill preamble and their role prompt, with `docs/DESIGN.md` substituted and the identical added restriction: “Do not read docs/egm/ or any prior review artifacts; they are outside the allowed sources.” They were told to read only the design and referenced files. The user's message “I approve the design” resolves the human review gate; header set to `passed`.
- **human_review_gate:** passed
- **readiness:** not-yet

### Round 2 disposition: 2026-12-18

- **Accepted and applied before the next round:** Strict whole-document validation now defines invalidation rules; constructor adapter injection and defensive snapshots are specified; purchase/result return shapes and canonical product prices are explicit; failed saves leave the entire snapshot unchanged; target calibration moved after M4 when timed routes exist. The M1 console check covers those persistence outcomes.
- **Deferred to later milestones per the approved scope:** paint/style presentation, carLook save feedback, and Shop copy are UI/equip details for M2/M6. They do not block the M1 progress/data handoff.
- **Next:** re-run all three reviewers against the updated document, with the implementation handoff explicitly scoped to M1.

---

## Round 3: 2026-12-18

- **round:** 3
- **date:** 2026-12-18
- **agent_type:** A `gpt-6`, B `gpt-6`, C `gpt-6`, spawned in parallel in one message
- **what was under review:** M1-scoped `docs/DESIGN.md` after strict save validation, adapter signatures, return contracts, and the calibration move to M5.
- **reports:** `goldfish-A-comprehension-r3.md`, `goldfish-B-critic-r3.md`, `goldfish-C-readiness-r3.md`
- **verdicts:** A understood M1 and the existing code paths. B raised 21 findings, many for later milestones. C NOT-READY with 6 questions: SPEC status, data exports/shape, fractional time handling, main wiring timing, target calibration milestone, and per-race null-target behavior.
- **convergence:** B and C both found the M2/M5 calibration contradiction. C's M1 questions were resolved in the next revision; B's active race, timing, gate, Shop, and equip findings are for M2–M6.
- **contract note:** Three fresh reviewers ran in parallel, with no shared conversation history, on `docs/DESIGN.md` and its referenced files only. They were told to exclude `docs/egm/`.
- **human_review_gate:** passed
- **readiness:** not-yet

### Round 3 disposition: 2026-12-18

- **Accepted and applied:** Updated SPEC status to identify M1 implementation scope; specified the race/endpoint exports and object shape; rounded submitted times in `recordResult`; delayed `main.js` construction until M2; aligned all target calibration references to M5; specified that unset targets affect only their own race.
- **Deferred:** Remaining B findings concern gameplay lifecycle, finish geometry, input, UI, and equip work outside M1. They are reviewed before their implementation milestones.

---

## Round 4: 2026-12-18

- **round:** 4
- **date:** 2026-12-18
- **agent_type:** A `gpt-6`, B `gpt-6`, C `gpt-6`, spawned in parallel in one message
- **what was under review:** M1 handoff after round 3 clarifications.
- **reports:** `goldfish-A-comprehension-r4.md`, `goldfish-B-critic-r4.md`, `goldfish-C-readiness-r4.md`
- **verdicts:** A understood M1 scope. B raised 24 findings, chiefly for later race and Shop milestones; C NOT-READY with one question about the console check's invocation and pass/fail result.
- **convergence:** A confirmed M1 contains only progress/data/check work. C's remaining question was a small M1 documentation gap.
- **contract note:** Three fresh reviewers ran in parallel with `docs/egm/` off-limits.
- **human_review_gate:** passed
- **readiness:** not-yet

### Round 4 disposition: 2026-12-18

- **Accepted and applied:** Documented the exact browser-console import, exported function, return value, logging, and throwing behavior for the M1 check.
- **Deferred:** B's lifecycle, calibration, gate, Shop, and broader validation-test suggestions apply to later milestones or exceed the requested quick M1 check.

---

## Round 5: 2026-12-18

- **round:** 5
- **date:** 2026-12-18
- **agent_type:** A `gpt-6`, B `gpt-6`, C `gpt-6`, spawned in parallel in one message
- **what was under review:** `docs/DESIGN.md` after round 4 check-invocation clarification.
- **reports:** `goldfish-A-comprehension-r5.md`, `goldfish-B-critic-r5.md`, `goldfish-C-readiness-r5.md`
- **verdicts:** A understood the M1 handoff. B raised 24 findings; current M1 outputs (endpoint values and quick-check breadth) are implementation work, and other findings target M2–M6. C READY with no questions.
- **convergence:** All three reviewers understood that M1 consists of the progress store, race data, and a manually invoked in-memory console check, with no main wiring, HUD, or race logic.
- **contract note:** Three fresh reviewers ran in parallel with no shared conversation history, and were told to read only the design and referenced files with `docs/egm/` off-limits. The user explicitly approved the design, satisfying the human review gate.
- **human_review_gate:** passed
- **readiness:** ready

### Round 5 disposition: 2026-12-18

- **Accepted and applied:** M1 scope and check invocation are explicit. Implement the coordinates and headings in race data and validate the save transaction behavior with the requested focused check.
- **Deferred:** Further race start, timing, gate, cancellation, Shop presentation, and equip decisions remain for their named milestones and will be reviewed before those milestones begin.
