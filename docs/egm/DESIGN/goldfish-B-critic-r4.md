# Goldfish B — critic report, round 4

The reviewer raised 24 findings, mainly outside M1: reverse/lateral velocity in equip checks; returning to Sports; repeatable target calibration and nitrous; endpoint safety and repeated-place identity; caller-supplied ranks; gate geometry and sampling; race/activity/split-screen transitions; input locking; cancellation paths; save failure UI; and future test coverage.

The M1-relevant findings included a sample save inconsistent with the new wallet invariant, a mismatch between eight unique endpoints and ten race endpoint slots, and an unspecified invocation/result for the console check. The last item was returned as the readiness review's only question. M1 does not implement the later race/Shop behaviors; endpoint values are authored in its data and validated in M2.
