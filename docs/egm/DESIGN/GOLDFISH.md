---
feature: DESIGN
design_doc_path: docs/DESIGN.md
date_opened: 2026-12-18
human_review_gate: pending
rounds: [1]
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
