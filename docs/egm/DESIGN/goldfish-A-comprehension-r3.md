# Goldfish A — comprehension report, round 3

The document describes five Ann Arbor driving races, their medal rewards, and a car shop. The immediate handoff is M1 only: a persistent progress store and race data, without HUD, race logic, or `main.js` wiring.

The existing game uses Lamp's `save`/`load` API, persists the equipped car through `carLook`, has a golf lifecycle to reference, and supplies landmarks/teleports and road data through the city modules. Its current HUD has no Time Trials or Shop.

M1 adds the shared progress store, race definitions, and an in-memory console check. The store tracks wallet cents, owned cars, and aggregate race bests; derives $2/$3/$4 rank totals and promotion deltas; and commits purchases and results only after a successful save. Five stable race IDs and ten endpoint placements are authored, with targets left null. Later milestones add the UI, timing, gate, medals, and Shop behavior.

The report notes that target calibration appeared in both M2 and M5, which the readiness reviewer also questioned.
