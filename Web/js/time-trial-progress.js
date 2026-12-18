import { save as lampSave, load as lampLoad } from '../lamp-game.js';
import { TIME_TRIAL_RACES } from './time-trial-data.js';

export const TIME_TRIAL_CAR_PRICES = Object.freeze({
  coupe: 100,
  muscle: 100,
  gt: 100,
  roadster: 100,
  supercar: 200
});

const RACE_IDS = new Set(TIME_TRIAL_RACES.map(({ id }) => id));
const CAR_KINDS = new Set(['sports', ...Object.keys(TIME_TRIAL_CAR_PRICES)]);
const MEDAL_PAYOUTS = Object.freeze({ Bronze: 200, Silver: 300, Gold: 400 });
const MEDAL_ORDER = Object.freeze({ Bronze: 1, Silver: 2, Gold: 3 });
const SAVE_KEY = 'timeTrials';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function freshState() {
  return { version: 1, walletCents: 0, ownedCars: ['sports'], races: {} };
}

function copyState(state) {
  const races = {};
  for (const [id, record] of Object.entries(state.races)) {
    races[id] = { bestMs: record.bestMs, rank: record.rank, paidCents: record.paidCents };
  }
  return {
    version: 1,
    walletCents: state.walletCents,
    ownedCars: [...state.ownedCars],
    races
  };
}

function validateState(value) {
  if (!isObject(value) || value.version !== 1 || !Number.isSafeInteger(value.walletCents) || value.walletCents < 0
      || !Array.isArray(value.ownedCars) || !isObject(value.races)) return false;

  const owned = new Set();
  for (const kind of value.ownedCars) {
    if (typeof kind !== 'string' || !CAR_KINDS.has(kind) || owned.has(kind)) return false;
    owned.add(kind);
  }
  if (!owned.has('sports')) return false;

  let earned = 0;
  for (const [raceId, record] of Object.entries(value.races)) {
    if (!RACE_IDS.has(raceId) || !isObject(record)
        || !Number.isSafeInteger(record.bestMs) || record.bestMs <= 0
        || !(record.rank === null || Object.hasOwn(MEDAL_PAYOUTS, record.rank))
        || !Number.isSafeInteger(record.paidCents) || record.paidCents !== (record.rank ? MEDAL_PAYOUTS[record.rank] : 0)) return false;
    earned += record.paidCents;
    if (!Number.isSafeInteger(earned)) return false;
  }

  let spent = 0;
  for (const kind of owned) {
    if (kind !== 'sports') spent += TIME_TRIAL_CAR_PRICES[kind];
    if (!Number.isSafeInteger(spent)) return false;
  }
  return value.walletCents === earned - spent;
}

function resultFailure(reason, snapshot) {
  return {
    ok: false,
    reason,
    snapshot,
    creditedCents: 0,
    bestTimeImproved: false,
    rankPromoted: false
  };
}

export class TimeTrialProgress {
  constructor({ saveFn = lampSave, loadFn = lampLoad } = {}) {
    this.saveFn = saveFn;
    this.state = freshState();
    try {
      const saved = loadFn(SAVE_KEY);
      if (validateState(saved)) this.state = copyState(saved);
    } catch (error) {
      // Invalid or unreadable progress starts fresh. The defaults are saved on the next mutation.
    }
  }

  snapshot() {
    return copyState(this.state);
  }

  owns(kind) {
    return this.state.ownedCars.includes(kind);
  }

  recordResult(raceId, result = {}) {
    if (!RACE_IDS.has(raceId)) return resultFailure('invalid-race', this.snapshot());
    if (!isObject(result)) return resultFailure('invalid-result', this.snapshot());
    const { timeMs, rank } = result;
    if (!Number.isFinite(timeMs) || timeMs <= 0
        || !['Bronze', 'Silver', 'Gold', 'Unranked'].includes(rank)) {
      return resultFailure('invalid-result', this.snapshot());
    }

    const bestMs = Math.round(timeMs);
    if (!Number.isSafeInteger(bestMs) || bestMs <= 0) return resultFailure('invalid-result', this.snapshot());

    const previous = this.state.races[raceId];
    const oldRank = previous?.rank ?? null;
    const bestTimeImproved = !previous || bestMs < previous.bestMs;
    const isMedal = Object.hasOwn(MEDAL_ORDER, rank);
    const rankPromoted = isMedal && (!oldRank || MEDAL_ORDER[rank] > MEDAL_ORDER[oldRank]);
    const nextRank = rankPromoted ? rank : oldRank;
    const previousPaidCents = previous?.paidCents ?? 0;
    const paidCents = nextRank ? MEDAL_PAYOUTS[nextRank] : 0;
    const creditedCents = paidCents - previousPaidCents;
    const next = this.snapshot();
    next.races[raceId] = {
      bestMs: bestTimeImproved ? bestMs : previous.bestMs,
      rank: nextRank,
      paidCents
    };
    next.walletCents += creditedCents;

    if (!this.#commit(next)) return resultFailure('save-failed', this.snapshot());
    return {
      ok: true,
      reason: null,
      snapshot: this.snapshot(),
      creditedCents,
      bestTimeImproved,
      rankPromoted
    };
  }

  purchase(kind) {
    if (!CAR_KINDS.has(kind)) return { ok: false, reason: 'unknown-car', snapshot: this.snapshot() };
    if (this.owns(kind)) return { ok: false, reason: 'already-owned', snapshot: this.snapshot() };
    const priceCents = TIME_TRIAL_CAR_PRICES[kind];
    if (!Number.isSafeInteger(priceCents)) return { ok: false, reason: 'unknown-car', snapshot: this.snapshot() };
    if (this.state.walletCents < priceCents) return { ok: false, reason: 'insufficient-funds', snapshot: this.snapshot() };

    const next = this.snapshot();
    next.walletCents -= priceCents;
    next.ownedCars.push(kind);
    if (!this.#commit(next)) return { ok: false, reason: 'save-failed', snapshot: this.snapshot() };
    return { ok: true, reason: null, snapshot: this.snapshot() };
  }

  #commit(next) {
    try {
      if (this.saveFn(SAVE_KEY, copyState(next)) !== true) return false;
    } catch (error) {
      return false;
    }
    this.state = copyState(next);
    return true;
  }
}
