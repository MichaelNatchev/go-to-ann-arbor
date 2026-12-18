# Ann Arbor Time Trials and Shop

**Status:** M1–M5 are complete. M6 Shop remains in this implementation session.

## HUD and race flow

Time Trials are player 1 only and are disabled while split screen is active. UI details are settled in M2.

Place the HUD controls in this order: **Teleport**, **Time Trials**, **Shop**, **Map**. The Time Trials popover lists all five races with best time, best rank, and that race's three target times. Selecting a race exposes **Race**, **Teleport to start**, and **Teleport to finish**. The teleport actions put the player in a car at the same safe, road-side anchors used by the race; they do not start a timer or award cash.

Show `—` for an unset best time or rank. The M2-only disabled Race state ended in M3: Race is enabled while idle and disabled during an active run. The Shop shows the wallet balance and Sports as owned, followed by Coupe, Muscle, GT, and Roadster at $1 each and Supercar at $2; each car offers Buy or Equip based on ownership. Equipping uses the existing car restyle path so the selected model's handling takes effect. Hide or disable the Time Trials and Shop controls while split screen is active.

Race puts the player at the start in a car, shows 3–2–1, and starts the HUD timer on GO. The world finish gate and minimap marker identify the finish. The route is free: no checkpoints or wrong-way penalty; crossing the finish gate completes the run. Teleporting, leaving the car, or starting another activity cancels an unfinished run without a record or payout. Use the golf minigame lifecycle and notices for setup, countdown, cancellation, and results.

The result screen shows the run time, all three target times, achieved rank (highlighted), cash earned, updated balance, and whether it set a new best. A run slower than Bronze is Unranked and earns no cash.

## Races and map check

| Race | Map data check | Staging note |
| --- | --- | --- |
| The Diag → Michigan Stadium | Both are named landmarks and have authored Teleport locations. | The Diag arrival is about 163 m from N University Ave; put the start grid on the drivable approach. The Stadium arrival is near S Main St and Potter Ave. |
| Michigan Union → Kerrytown | Both are named landmarks and have authored Teleport locations. | S State St is about 15 m from the Union arrival; N Fifth Ave is about 2 m from Kerrytown. |
| Main St → Gallup Park | Main St has an authored Teleport location on S Main St; Gallup Park is a named landmark and Teleport destination. | Put the Gallup finish at a tested road-side park access, not at the canoe livery point (about 91 m from Huron Pkwy). |
| Lurie Tower → Michigan Union | **UM Lurie Tower** exists in `GEO.places` at approximately (2655.9, −1372.4); it has no authored Teleport location. The Union is a named landmark and Teleport destination. | Add a curated start anchor near Bonisteel Blvd (about 179 m from the mapped tower point), then confirm safe car placement. |
| Michigan Stadium → Nichols Arboretum | Both are named landmarks and have authored Teleport locations. | Finish at a reachable Arb perimeter access, not the wooded landmark centre; the current Arb Teleport point is more than 300 m from a named road. |

All five places exist in map data, so no swap is needed. Set exact start grids and finish gates on safe, drivable approaches. The coordinates and road distances were checked against `Web/js/city-config.js` and `Web/js/city-geodata.js` using the current authored arrivals and `nearestRoads`.

## Target times and rank

Each race has three time targets: **Gold**, **Silver**, and **Bronze**, fastest to slowest. Award the best target beaten: time at or below Gold earns Gold; otherwise a time at or below Silver earns Silver; otherwise a time at or below Bronze earns Bronze; slower is Unranked. Runs are scored only against these targets. Show all three target times in the race list and result screen, including which target the player beat.

M1 left target times unset; M5 populates them after the finish gate is playable and shows any still-unset target as TBD. Bronze is set for an easy starter Sports run. Any shop car can run any race; its model-specific handling applies.

Current targets use the minimap's shortest directed road route between the authored anchors, including their staging offsets. Gold uses 18 m/s, Silver 14 m/s, and Bronze 9 m/s to leave a comfortable starter-car margin.

| Race | Route length | Gold | Silver | Bronze |
| --- | ---: | ---: | ---: | ---: |
| The Diag → Michigan Stadium | 2,409 m | 2:13.833 | 2:52.071 | 4:27.667 |
| Michigan Union → Kerrytown | 1,481 m | 1:22.278 | 1:45.786 | 2:44.556 |
| Main St → Gallup Park | 4,273 m | 3:57.389 | 5:05.214 | 7:54.778 |
| Lurie Tower → Michigan Union | 3,551 m | 3:17.278 | 4:13.643 | 6:34.556 |
| Michigan Stadium → Nichols Arboretum | 3,886 m | 3:35.889 | 4:37.571 | 7:11.778 |

## In-game cash and Shop

Cash is local, fictional **in-game USD**, not real-money payment or payout. Display dollars and store integer cents. Reward the best rank reached on each race once: Bronze pays $2 total, Silver $3 total, and Gold $4 total. When a player promotes, pay only the difference from that race's previous payout: Bronze→Silver $1, Silver→Gold $1, Bronze→Gold $2. Replays at the same rank, Unranked runs, and cancelled runs pay $0.

The player starts with the existing `sports` car already owned and a $0 balance. The Shop offers five additional modeled cars from `BODY_SPECS`: Coupe, Muscle, GT, Roadster, and Supercar. Coupe, Muscle, GT, and Roadster cost $1 each; Supercar costs $2. Supercar is the premium choice: its handling data gives it the highest top speed and grip among these five. Three Bronze results earn $6, enough to buy the full lineup. Shop cards show the model, a short handling description, price or Owned status, and Buy/Equip.

Buying permanently unlocks a car; equipping an owned car is free. Equipping changes the actual model kind and its built-in handling, not only its paint. Disable purchases and equips during a race; allow equip only while the car is stopped. No resale or refunds in the first version.

## Progress and persistence

`TimeTrialProgress` is the shared foundation for wallet, ownership, and race records. It uses the existing `save`/`load` API and a versioned `timeTrials` key containing integer `walletCents`, owned car kinds, and per-race best time, rank, and credited payout. The starter `sports` car is always owned. `TimeTrialProgress` is implemented in M1 before race payouts or Shop actions use it.

On a completed ranked result, record the new best and update its payout and the wallet in one save. A same-rank faster best updates the time but pays nothing. A car purchase atomically deducts its price and adds the kind to ownership. Keep equipped model selection in the existing player `carLook` save. Reset Game may restore the starting car but must preserve wallet, purchases, and race records. Missing, invalid, or corrupted data, including an unsupported version, starts fresh at Sports, $0, and no records. A failed save must not be displayed as a credited payout or completed purchase. Two-tab conflicts are out of scope; the latest successful save wins.

## Race-section teleports

Every race entry exposes both endpoints: Diag, Michigan Stadium, Michigan Union, Kerrytown, Main St, Gallup Park, Lurie Tower, and Nichols Arboretum, including repeated spots on different races. Each action teleports in car mode to the same safe road-side anchor and heading used by that race, labelled Start or Finish. This gives all ten race endpoints a teleport action inside the Time Trials HUD. Teleports never count as gate crossings, start the timer, or award money. M1 authors eight unique endpoint coordinates and headings, including a curated Lurie Tower approach, for the ten repeated start/finish references; M2 verifies placement and can move an anchor to a nearby drivable approach if needed.
