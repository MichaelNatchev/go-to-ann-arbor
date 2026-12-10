# Ann Arbor Time Trials

**Status:** planning only; no game code in this change.

## Player flow

Place the HUD controls in this order: **Teleport**, **Time Trials**, **Shop**, **Map**. Time Trials opens a native HUD popover listing five races with each personal best and earned rank. Expanding a race shows **Race**, **Teleport to start**, and **Teleport to finish** actions. The two teleport actions put the player in a car at that race's safe, road-side start grid or finish gate; they do not start a timer or award cash. Selecting Race puts the player at the start, shows a 3–2–1 countdown, and starts the HUD timer on GO. A world finish gate and minimap marker identify the finish. The player may take any route; only crossing the finish gate completes the run.

At the finish, show elapsed time, rank, comparison with the saved rival replay, whether the run is a new best, cash earned, and the updated balance. A first run has no rival replay; say so and save it as the initial best. Notices announce countdown, start, cancellation, finish, and any payout. Follow the golf flow for starting and cleaning up a minigame. Starting or cancelling another activity, teleporting, or leaving the car cancels an unfinished run without recording it.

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

## In-game cash and Shop

Cash is fictional, local **in-game USD**; there are no real-money payments or payouts. Display whole-dollar prices and rewards, but store integer cents. Rank is derived from the race's best time against per-race thresholds. Award its rank payout once per race: the first medal pays that rank's full amount; reaching a higher rank later pays only the difference from that race's previous payout. A better time in the same rank pays nothing. An unranked finish and an interrupted run pay $0. This prevents repeat runs from farming cash while rewarding time improvement.

| Best rank reached on a race | Total payout for that race | Promotion pays |
| --- | ---: | ---: |
| Unranked | $0 | $0 |
| Bronze | $2 | $2 |
| Silver | $3 | $1 more |
| Gold | $4 | $1 more |
| Wolverine | $5 | $1 more |

The player starts with the existing `sports` car already owned and a $0 balance. The Shop offers five additional, already modeled car kinds from `js/cars.js` / `BODY_SPECS`: coupe, muscle, GT, roadster, and supercar. Coupe, muscle, GT, and roadster cost $1 each; the supercar costs $2. The supercar is the premium pick because its handling data gives it the highest listed top speed and grip among these cars. Three Bronze race payouts earn $6, enough to buy all five offers. Bronze thresholds must remain achievable in the starter sports car.

Shop cards show model name, short handling description, price or Owned status, and Buy/Equip. A purchase permanently unlocks a car; equipping an owned car is free and changes the player's current car through the existing car-restyle path. No resale or refunds in the first version. Buying and switching cars is disabled during an active race.

## Persistence

Store race bests, best-run ghost samples, wallet balance, and owned car kinds together in the versioned `timeTrials` record through the existing `save`/`load` API (`Lamp` storage). Each race record tracks the total rank payout already credited. A finish updates best time, rank, credited payout, and wallet in one write; a purchase updates balance and ownership in one write. Keep equipped car selection in the existing player save (`carLook`). The starter sports car is always owned. Do not change golf or reset wallet, purchases, or race records when Reset Game returns the car to its starting setup. Missing or invalid records start safely with the sports car and $0. A failed save must not be reported as a completed purchase or credited payout.

## Teleport coverage

Every race-detail card exposes both endpoints, including Lurie Tower, Gallup Park, and the Arb, which lack a directly usable car arrival at the exact named-place point. Each action teleports to the same safe road-side anchor used by the race and clearly labels it as that endpoint. Use the common car-mode and teleport/camera-reset path. Teleporting never counts as a finish, starts a race, or earns money. Confirm all ten endpoint actions land in a car without trapping it; tune an anchor or suggest a nearby drivable approach if one fails.
