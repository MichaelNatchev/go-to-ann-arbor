NOT-READY

1. The progress store says to validate saved data but does not define which malformed fields or partial records invalidate the whole save versus being discarded or repaired. What validation and recovery rules should it use? (doc: “TimeTrialProgress” and suggested initial shape; `docs/SPEC.md`, “Progress and persistence”)
2. The M1 console check needs an in-memory save/load adapter, but the `TimeTrialProgress` constructor or other adapter injection point is unspecified. How should the check provide that adapter? (doc: “Proposed files and interfaces” and M1)
3. `purchase(kind)` has no return contract, though `CarShop` must know whether a purchase succeeded and show a save-failed notice when persistence fails. What should it return for success, validation rejection, and save failure? (doc: “TimeTrialProgress” and “CarShop”)
4. `equip(kind)` calls `restyleCar({ kind, hex, style })`, but the source of `hex` and `style` is unspecified. Should equipping preserve the current paint and style or use product defaults? (doc: “CarShop”)
5. The plan requires saving `carLook` on equip, but the existing `savePlayerState()` does not report save success. If that save fails, should the equip remain applied, revert, or notify the player? (doc: “CarShop”; file: `Web/js/main.js`, `savePlayerState()`)
6. The spec requires a short handling description for each Shop card, but the design lists only products and prices. What descriptions should the cards show? (doc: “CarShop”; `docs/SPEC.md`, “In-game cash and Shop”)
