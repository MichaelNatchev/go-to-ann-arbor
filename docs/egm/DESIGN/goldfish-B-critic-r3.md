# Goldfish B — critic report, round 3

The reviewer found that the progress store still lacked exact validation rules, adapter signatures, and purchase return values. Other progress issues included unclear snapshot ownership, equip-save failure handling, an unsafe signed-speed predicate, incomplete product paint data, and no explicit shared price authority.

Race and lifecycle findings included missing start/re-entry rules, gate geometry and frame sampling, null-target behavior and time rounding, calibration conditions, activity/mode cancellation coverage, split-screen activation during a run, input blocking, result/menu transitions, and failure tests. The reviewer also noted that the route calibration instructions were scheduled before a playable race clock and finish gate existed, and that endpoint values were still implementation outputs.

Several issues applied only to later milestones. The M1-blocking progress-store questions were validation policy, adapter/purchase contracts, and the M2/M5 calibration conflict. These were addressed in the next design revision; gameplay/UI/equip questions remain deferred to their named milestones.
