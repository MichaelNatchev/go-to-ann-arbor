# Ann Arbor Time Trials

**Status:** planning only; no game code in this change.

## Player flow

Add a **Time Trials** button beside Teleport and Map. It opens a native HUD popover listing five races with each personal best and earned rank. Selecting a race puts the player in the car at a safe road-side start, shows a 3–2–1 countdown, and starts the HUD timer on GO. A world finish gate and minimap marker identify the finish. The player may take any route; only crossing the finish gate completes the run.

At the finish, show elapsed time, rank, comparison with the saved rival replay, and whether the run is a new best. A first run has no rival replay; say so and save it as the initial best. Notices announce countdown, start, cancellation, and finish. Follow the golf flow for starting and cleaning up a minigame. Starting or cancelling another activity, teleporting, or leaving the car cancels an unfinished run without recording it.

## Races and map check

| Race | Map data check | Staging note |
| --- | --- | --- |
| The Diag → Michigan Stadium | Both are named landmarks and have authored Teleport locations. | The Diag arrival is about 163 m from N University Ave; put the start grid on the drivable approach. The Stadium arrival is near S Main St and Potter Ave. |
| Michigan Union → Kerrytown | Both are named landmarks and have authored Teleport locations. | S State St is about 15 m from the Union arrival; N Fifth Ave is about 2 m from Kerrytown. |
| Main St → Gallup Park | Main St has an authored Teleport location on S Main St; Gallup Park is a named landmark and Teleport destination. | Put the Gallup finish at a tested road-side park access, not at the canoe livery point (about 91 m from Huron Pkwy). |
| Lurie Tower → Michigan Union | **UM Lurie Tower** exists in `GEO.places` at approximately (2655.9, −1372.4); it has no authored Teleport location. The Union is a named landmark and Teleport destination. | Add a curated start anchor near Bonisteel Blvd (about 179 m from the mapped tower point), then confirm safe car placement. |
| Michigan Stadium → Nichols Arboretum | Both are named landmarks and have authored Teleport locations. | Finish at a reachable Arb perimeter access, not the wooded landmark centre; road checks put the current Arb Teleport point more than 300 m from a named road. |

All five places exist in the map data, so no swap is needed. Exact start grids and gates must be set on safe, drivable approaches during route setup. The coordinates and road distances above were checked against `js/city-config.js` and `js/city-geodata.js` using the current authored arrivals and `nearestRoads`.

## Rival and ranking

**Recommendation: use a non-colliding ghost replay of the player's saved best run.** Traffic cars follow the road graph inside `traffic.js`, but their routes and entities are managed by the traffic simulation rather than exposed as race opponents. A live opponent would add path selection, traffic interaction, and difficulty tuning. A ghost reuses the race's recorded poses and gives a consistent head-to-head comparison without affecting driving.

The ghost is the previous best for that race and is replaced only when a faster run is saved. Compare finish times to report win, loss, or tie. On a first run, show “No rival replay yet.” Bronze, Silver, Gold, and Wolverine are per-race target-time bands; the achieved band is the displayed rank. Under the recommended ghost design, rank is set by target times rather than opponent difficulty. A later live-AI option can use those bands to tune rival pace.

## Persistence

Store each race's best time in integer milliseconds, derived rank, and best-run ghost samples through the existing `save`/`load` API (`Lamp` storage). Keep Time Trials under its own versioned `timeTrials` key; do not change golf or player-save records. Save only completed runs. Missing or invalid records display as no time/no rank and must not prevent a race.
