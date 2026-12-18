NOT-READY

1. `docs/SPEC.md` still described the change as planning only while the design authorized M1 implementation.
2. Race-data exports and the shared race/endpoint object shape were unspecified.
3. The store's handling of fractional `timeMs` was unspecified.
4. The design said to construct the store in `main.js`, although M1 has no consumers or wiring.
5. Calibration was assigned to M2 in some sections and M5 in another.
6. “Until all targets are set” did not specify whether ranking was blocked per race or globally.
