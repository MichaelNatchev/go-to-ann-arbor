// The city uses x east, z south. A heading of zero faces south (+z).
// These endpoints are projected onto the named paved road approaches; M2 validates spawn clearance in game.
export const TIME_TRIAL_ENDPOINTS = Object.freeze({
  // N University Ave, 163 m from the mapped Diag arrival.
  diag: Object.freeze({ id: 'diag', name: 'The Diag', x: 843.9, z: 121.1, heading: -1.559 }),
  // S Main St, beside the Michigan Stadium arrival.
  stadium: Object.freeze({ id: 'stadium', name: 'Michigan Stadium', x: -157.0, z: 1449.7, heading: 0.015 }),
  // S State St, next to the Michigan Union.
  union: Object.freeze({ id: 'union', name: 'Michigan Union', x: 633.1, z: 470.3, heading: Math.PI }),
  // N Fifth Ave, beside the Kerrytown arrival.
  kerrytown: Object.freeze({ id: 'kerrytown', name: 'Kerrytown', x: 209.6, z: -585.9, heading: Math.PI - 0.05 }),
  // S Main St, near the authored Main St Teleport location.
  mainst: Object.freeze({ id: 'mainst', name: 'Main St', x: -22.3, z: 111.9, heading: Math.PI - 0.037 }),
  // Geddes Ave access by Gallup Park, not the canoe livery arrival.
  gallup: Object.freeze({ id: 'gallup', name: 'Gallup Park', x: 3877.2, z: 578.2, heading: 1.27 }),
  // Bonisteel Blvd, 179 m from UM Lurie Tower's mapped point.
  lurie: Object.freeze({ id: 'lurie', name: 'Lurie Tower', x: 2654.8, z: -1193.0, heading: -1.577 }),
  // Regent Dr road approach at the Arb perimeter, rather than the wooded arrival.
  arb: Object.freeze({ id: 'arb', name: 'Nichols Arboretum', x: 2426.7, z: 21.2, heading: -1.158 })
});

// Targets follow the city's shortest mapped road route between the nearest junctions,
// including the authored staging offsets. Bronze uses a lower 9 m/s average for starter-car margin.
const targets = (routeMeters) => Object.freeze({
  goldMs: Math.round(routeMeters / 18 * 1000),
  silverMs: Math.round(routeMeters / 14 * 1000),
  bronzeMs: Math.round(routeMeters / 9 * 1000)
});
const race = (id, name, start, finish, routeMeters) => Object.freeze({
  id,
  name,
  start: TIME_TRIAL_ENDPOINTS[start],
  finish: TIME_TRIAL_ENDPOINTS[finish],
  targets: targets(routeMeters)
});

// Route lengths in metres from the same directed shortest-route graph used by the minimap GPS.
export const TIME_TRIAL_RACES = Object.freeze([
  race('diag-stadium', 'The Diag → Michigan Stadium', 'diag', 'stadium', 2409),
  race('union-kerrytown', 'Michigan Union → Kerrytown', 'union', 'kerrytown', 1481),
  race('main-gallup', 'Main St → Gallup Park', 'mainst', 'gallup', 4273),
  race('lurie-union', 'Lurie Tower → Michigan Union', 'lurie', 'union', 3551),
  race('stadium-arb', 'Michigan Stadium → Nichols Arboretum', 'stadium', 'arb', 3886)
]);
