import { TIME_TRIAL_ENDPOINTS, TIME_TRIAL_RACES } from './time-trial-data.js';
import { TimeTrialProgress } from './time-trial-progress.js';

const clone = (value) => value == null ? null : JSON.parse(JSON.stringify(value));

// Import this module in the game page, then call runTimeTrialProgressCheck() in the console.
// The check injects its own adapter, so it never reads or writes the player's real progress.
export function runTimeTrialProgressCheck() {
  let checks = 0;
  const assert = (condition, message) => {
    if (!condition) throw new Error(`TimeTrialProgress check failed: ${message}`);
    checks++;
  };

  try {
    const raceIds = TIME_TRIAL_RACES.map(({ id }) => id);
    const endpointIds = Object.keys(TIME_TRIAL_ENDPOINTS);
    assert(raceIds.length === 5 && new Set(raceIds).size === 5, 'five unique race IDs');
    assert(endpointIds.length === 8, 'eight shared endpoint anchors');
    assert(TIME_TRIAL_RACES.every((race) => race.start && race.finish
      && TIME_TRIAL_ENDPOINTS[race.start.id] === race.start
      && TIME_TRIAL_ENDPOINTS[race.finish.id] === race.finish
      && race.targets.goldMs === null && race.targets.silverMs === null && race.targets.bronzeMs === null), 'race references and null targets');
    assert(Object.entries(TIME_TRIAL_ENDPOINTS).every(([id, endpoint]) => id === endpoint.id
      && Number.isFinite(endpoint.x) && Number.isFinite(endpoint.z) && Number.isFinite(endpoint.heading)), 'finite endpoint coordinates and headings');

    const values = new Map();
    let failWrites = false;
    const adapter = {
      saveFn(key, value) {
        if (failWrites) return false;
        values.set(key, clone(value));
        return true;
      },
      loadFn(key) { return clone(values.get(key) ?? null); }
    };

    values.set('timeTrials', { version: 99, walletCents: 900, ownedCars: ['sports'], races: {} });
    const progress = new TimeTrialProgress(adapter);
    assert(progress.snapshot().walletCents === 0 && progress.owns('sports')
      && Object.keys(progress.snapshot().races).length === 0, 'unsupported save starts fresh');

    const firstBronze = progress.recordResult('diag-stadium', { timeMs: 60000, rank: 'Bronze' });
    assert(firstBronze.ok && firstBronze.creditedCents === 200 && firstBronze.rankPromoted, 'Bronze pays $2');
    const afterReload = new TimeTrialProgress(adapter);
    assert(afterReload.snapshot().walletCents === 200
      && afterReload.snapshot().races['diag-stadium'].paidCents === 200, 'save/load round-trip');

    const bought = afterReload.purchase('coupe');
    assert(bought.ok && bought.snapshot.walletCents === 100 && afterReload.owns('coupe'), 'purchase deducts $1 and owns the car');
    assert(afterReload.purchase('coupe').reason === 'already-owned', 'duplicate purchase rejected');

    const silver = afterReload.recordResult('diag-stadium', { timeMs: 58000, rank: 'Silver' });
    const gold = afterReload.recordResult('diag-stadium', { timeMs: 56000, rank: 'Gold' });
    const goldReplay = afterReload.recordResult('diag-stadium', { timeMs: 55000, rank: 'Gold' });
    assert(silver.creditedCents === 100 && gold.creditedCents === 100
      && goldReplay.creditedCents === 0 && !goldReplay.rankPromoted, 'promotion pays only rank differences');

    const fasterUnranked = afterReload.recordResult('diag-stadium', { timeMs: 50000, rank: 'Unranked' });
    assert(fasterUnranked.bestTimeImproved && !fasterUnranked.rankPromoted
      && fasterUnranked.creditedCents === 0 && fasterUnranked.snapshot.races['diag-stadium'].rank === 'Gold'
      && fasterUnranked.snapshot.walletCents === 300, 'Unranked personal best does not change medal or wallet');

    const exposed = afterReload.snapshot();
    exposed.ownedCars.push('muscle');
    exposed.races['diag-stadium'].paidCents = 0;
    assert(!afterReload.owns('muscle') && afterReload.snapshot().races['diag-stadium'].paidCents === 400, 'snapshot is a deep defensive copy');

    const beforeFailedWrite = afterReload.snapshot();
    failWrites = true;
    const failed = afterReload.recordResult('union-kerrytown', { timeMs: 70000, rank: 'Bronze' });
    assert(!failed.ok && failed.reason === 'save-failed'
      && JSON.stringify(afterReload.snapshot()) === JSON.stringify(beforeFailedWrite), 'failed save preserves the entire snapshot');

    const result = { ok: true, checks };
    console.log(`TimeTrialProgress check passed (${checks} checks).`);
    return result;
  } catch (error) {
    console.error(error);
    throw error;
  }
}
