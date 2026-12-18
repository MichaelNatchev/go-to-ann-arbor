import * as THREE from 'three/webgpu';
import { TIME_TRIAL_RACES } from './time-trial-data.js';

const TARGETS = Object.freeze([
  ['Gold', 'goldMs'],
  ['Silver', 'silverMs'],
  ['Bronze', 'bronzeMs']
]);

function formatTime(ms) {
  if (!Number.isSafeInteger(ms) || ms < 0) return '—';
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1_000);
  const millis = ms % 1_000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

function formatMoney(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2
  }).format(cents / 100);
}

function button(label, className, attributes = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label;
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  return el;
}

function positionOf(car) {
  const position = car?.position;
  return position && Number.isFinite(position.x) && Number.isFinite(position.z)
    ? { x: position.x, z: position.z }
    : null;
}

export class TimeTrials {
  constructor({ progress, onTeleport, closeMenus = () => {}, getCar = () => null, canStart = () => true,
    mapSystem = null, scene = null, groundHeight = () => 0, notice = () => {}, onStateChange = () => {} }) {
    this.progress = progress;
    this.onTeleport = onTeleport;
    this.closeMenus = closeMenus;
    this.getCar = getCar;
    this.canStart = canStart;
    this.mapSystem = mapSystem;
    this.groundHeight = groundHeight;
    this.notice = notice;
    this.onStateChange = onStateChange;
    this.popover = document.getElementById('time-trials-popover');
    this.list = document.getElementById('time-trials-list');
    this.resultEl = document.getElementById('tt-result');
    this.hud = document.getElementById('time-trial-hud');
    this.expanded = new Set();
    this.race = null;
    this.phase = 'idle';
    this.countdownEndsAt = 0;
    this.startedAt = 0;
    this.goUntil = 0;
    this.hudClearAt = 0;
    this.previousCarPosition = null;
    this.lastHudText = '';
    this.onClick = (event) => this.handleClick(event);
    this.onBeforeToggle = (event) => {
      if (event.newState === 'open') this.render();
    };
    this.list?.addEventListener('click', this.onClick);
    this.popover?.addEventListener('beforetoggle', this.onBeforeToggle);
    this.finishGate = this.makeFinishGate(scene);
    this.render();
  }

  get active() { return this.phase === 'countdown' || this.phase === 'running'; }
  get inputLocked() { return this.phase === 'countdown'; }

  makeFinishGate(scene) {
    if (!scene) return null;
    const group = new THREE.Group();
    group.name = 'TimeTrialFinishGate';
    group.visible = false;
    const material = new THREE.MeshBasicMaterial({ color: 0xffcb05 });
    const postGeometry = new THREE.BoxGeometry(0.24, 4.4, 0.24);
    const beamGeometry = new THREE.BoxGeometry(14, 0.34, 0.34);
    for (const x of [-6.8, 6.8]) {
      const post = new THREE.Mesh(postGeometry, material);
      post.position.set(x, 2.2, 0);
      group.add(post);
    }
    const beam = new THREE.Mesh(beamGeometry, material);
    beam.position.set(0, 4.35, 0);
    group.add(beam);
    scene.add(group);
    return { group, postGeometry, beamGeometry, material };
  }

  openMenu() {
    this.render();
    if (this.popover && !this.popover.matches(':popover-open')) this.popover.showPopover();
  }

  showRace(raceId) {
    if (!TIME_TRIAL_RACES.some((race) => race.id === raceId)) return false;
    this.expanded.add(raceId);
    this.render();
    return true;
  }

  teleportToEndpoint(raceId, endpointName) {
    const race = TIME_TRIAL_RACES.find((item) => item.id === raceId);
    const endpoint = race?.[endpointName];
    if (!endpoint || !['start', 'finish'].includes(endpointName)) return false;
    this.cancel('teleport');
    this.onTeleport(endpoint);
    this.closeMenus();
    return true;
  }

  handleClick(event) {
    const action = event.target.closest('[data-action]');
    if (!action || !this.list?.contains(action)) return;
    const raceId = action.dataset.raceId;
    if (action.dataset.action === 'expand') {
      if (this.expanded.has(raceId)) this.expanded.delete(raceId);
      else this.expanded.add(raceId);
      this.render();
      return;
    }
    if (action.dataset.action === 'race') this.start(raceId);
    if (action.dataset.action === 'teleport') this.teleportToEndpoint(raceId, action.dataset.endpoint);
  }

  start(raceId) {
    const race = TIME_TRIAL_RACES.find((item) => item.id === raceId);
    if (!race || this.active || !this.canStart()) return false;
    this.cancel(null, { silent: true });
    const destination = this.onTeleport(race.start);
    if (!destination) {
      this.notice('Could not reach the race starting line.');
      return false;
    }

    this.race = race;
    this.resultEl?.replaceChildren();
    if (this.resultEl) this.resultEl.hidden = true;
    this.phase = 'countdown';
    this.countdownEndsAt = performance.now() + 3000;
    this.startedAt = 0;
    this.goUntil = 0;
    this.previousCarPosition = positionOf(this.getCar());
    this.hudClearAt = 0;
    this.setFinishVisuals(race.finish);
    this.closeMenus();
    this.updateHud('3');
    this.render();
    this.onStateChange();
    return true;
  }

  setFinishVisuals(endpoint) {
    if (this.finishGate) {
      this.finishGate.group.position.set(endpoint.x, this.groundHeight(endpoint.x, endpoint.z), endpoint.z);
      this.finishGate.group.rotation.y = endpoint.heading;
      this.finishGate.group.visible = true;
    }
    this.mapSystem?.setRaceMarker(endpoint);
  }

  clearRaceVisuals() {
    if (this.finishGate) this.finishGate.group.visible = false;
    this.mapSystem?.clearRaceMarker();
  }

  updateHud(text) {
    if (!this.hud || text === this.lastHudText) return;
    this.lastHudText = text;
    this.hud.textContent = text;
    this.hud.hidden = !text;
    this.hud.classList.toggle('is-countdown', this.phase === 'countdown');
    this.hud.classList.toggle('is-finished', this.phase === 'finished');
  }

  update() {
    const now = performance.now();
    if (this.phase === 'countdown') {
      const left = this.countdownEndsAt - now;
      if (left <= 0) {
        this.phase = 'running';
        this.startedAt = this.countdownEndsAt;
        this.goUntil = this.countdownEndsAt + 700;
        this.previousCarPosition = positionOf(this.getCar());
        this.updateHud('GO!');
        this.render();
        this.onStateChange();
      } else {
        this.updateHud(String(Math.ceil(left / 1000)));
      }
      return;
    }
    if (this.phase === 'running') {
      const timeMs = Math.max(0, Math.round(now - this.startedAt));
      this.updateHud(now < this.goUntil ? 'GO!' : formatTime(timeMs));
      const current = positionOf(this.getCar());
      if (current && this.previousCarPosition && this.crossedFinish(this.previousCarPosition, current, this.race.finish)) {
        this.finish(timeMs);
        return;
      }
      this.previousCarPosition = current;
      return;
    }
    if (this.phase === 'finished' && now >= this.hudClearAt) {
      this.phase = 'idle';
      this.race = null;
      this.updateHud('');
      this.render();
      this.onStateChange();
    }
  }

  crossedFinish(previous, current, finish) {
    const nx = Math.sin(finish.heading), nz = Math.cos(finish.heading);
    const tx = Math.cos(finish.heading), tz = -Math.sin(finish.heading);
    const before = (previous.x - finish.x) * nx + (previous.z - finish.z) * nz;
    const after = (current.x - finish.x) * nx + (current.z - finish.z) * nz;
    if (before === after || before * after > 0) return false;
    const fraction = before / (before - after);
    if (fraction < 0 || fraction > 1) return false;
    const x = previous.x + (current.x - previous.x) * fraction;
    const z = previous.z + (current.z - previous.z) * fraction;
    const lateral = (x - finish.x) * tx + (z - finish.z) * tz;
    return Math.abs(lateral) <= 7;
  }

  rankFor(race, timeMs) {
    if (TARGETS.some(([, key]) => !Number.isSafeInteger(race.targets[key]) || race.targets[key] <= 0)) return 'Unranked';
    for (const [rank, key] of TARGETS) if (timeMs <= race.targets[key]) return rank;
    return 'Unranked';
  }

  finish(timeMs) {
    if (this.phase !== 'running') return false;
    const race = this.race;
    const rank = this.rankFor(race, timeMs);
    const settlement = this.progress.recordResult(race.id, { timeMs, rank });
    const result = { race, timeMs, rank, settlement };
    this.phase = 'finished';
    this.clearRaceVisuals();
    this.previousCarPosition = null;
    this.hudClearAt = performance.now() + 5000;
    this.updateHud(`Finished · ${formatTime(timeMs)}`);
    this.notice(settlement.ok
      ? `Finished ${race.name} · ${rank} · ${formatTime(timeMs)}`
      : 'Race result could not be saved.');
    this.render();
    this.onStateChange();
    this.openMenu();
    this.renderResult(result);
    return result;
  }

  renderResult({ race, timeMs, rank, settlement }) {
    if (!this.resultEl) return;
    const saved = settlement.snapshot.races[race.id];
    const earned = settlement.ok ? settlement.creditedCents : 0;
    const card = document.createElement('section');
    card.className = 'tt-result-card';

    const heading = document.createElement('div');
    heading.className = 'tt-result-heading';
    const raceName = document.createElement('span');
    raceName.className = 'tt-result-race';
    raceName.textContent = race.name;
    const runTime = document.createElement('strong');
    runTime.className = 'tt-result-time';
    runTime.textContent = formatTime(timeMs);
    heading.append(raceName, runTime);

    const outcome = document.createElement('div');
    outcome.className = 'tt-result-outcome';
    const medal = document.createElement('strong');
    medal.className = `tt-result-rank${rank === 'Unranked' ? ' is-unranked' : ''}`;
    medal.textContent = rank;
    const best = document.createElement('span');
    best.textContent = settlement.ok && settlement.bestTimeImproved ? 'New personal best' : `Best ${formatTime(saved?.bestMs)}`;
    outcome.append(medal, best);

    const targets = document.createElement('div');
    targets.className = 'tt-result-targets';
    for (const [label, key] of TARGETS) {
      const target = document.createElement('div');
      target.className = 'tt-result-target';
      if (rank === label) target.classList.add('is-achieved');
      const name = document.createElement('span');
      name.textContent = label;
      const value = document.createElement('strong');
      value.textContent = race.targets[key] == null ? 'TBD' : formatTime(race.targets[key]);
      target.append(name, value);
      targets.append(target);
    }

    const wallet = document.createElement('div');
    wallet.className = 'tt-result-wallet';
    const earnedRow = document.createElement('span');
    earnedRow.textContent = 'Cash earned';
    const earnedValue = document.createElement('strong');
    earnedValue.textContent = `+${formatMoney(earned)}`;
    const balanceRow = document.createElement('span');
    balanceRow.textContent = 'Balance';
    const balanceValue = document.createElement('strong');
    balanceValue.textContent = formatMoney(settlement.snapshot.walletCents);
    wallet.append(earnedRow, earnedValue, balanceRow, balanceValue);

    card.append(heading, outcome, targets, wallet);
    if (!settlement.ok) {
      const error = document.createElement('p');
      error.className = 'tt-result-error';
      error.textContent = settlement.reason === 'save-failed'
        ? 'This result could not be saved. No cash was credited.'
        : 'This result could not be recorded.';
      card.append(error);
    }
    this.resultEl.replaceChildren(card);
    this.resultEl.hidden = false;
  }

  cancel(reason = null, { silent = false } = {}) {
    if (!this.active) return false;
    this.phase = 'idle';
    this.race = null;
    this.previousCarPosition = null;
    this.countdownEndsAt = this.startedAt = this.goUntil = this.hudClearAt = 0;
    this.clearRaceVisuals();
    this.updateHud('');
    this.render();
    this.onStateChange();
    if (reason && !silent) this.notice(`Time Trial canceled · ${reason}`);
    return true;
  }

  render() {
    if (!this.list || !this.progress) return;
    const snapshot = this.progress.snapshot();
    const cards = TIME_TRIAL_RACES.map((race) => {
      const record = snapshot.races[race.id];
      const expanded = this.expanded.has(race.id);
      const card = document.createElement('article');
      card.className = 'tt-race-card';

      const toggle = button('', 'tt-race-toggle', {
        'data-action': 'expand',
        'data-race-id': race.id,
        'aria-expanded': String(expanded),
        'aria-controls': `tt-details-${race.id}`
      });
      const summary = document.createElement('span');
      const name = document.createElement('span');
      name.className = 'tt-race-name';
      name.textContent = race.name;
      const best = document.createElement('span');
      best.className = 'tt-race-best';
      best.append('Best ', document.createElement('strong'));
      best.lastChild.textContent = formatTime(record?.bestMs);
      best.append(' · Rank ', document.createElement('strong'));
      best.lastChild.textContent = record?.rank || '—';
      summary.append(name, best);
      const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chevron.classList.add('tt-race-chevron');
      chevron.setAttribute('viewBox', '0 0 24 24');
      chevron.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'm7 9 5 5 5-5');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '2');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      chevron.append(path);
      toggle.append(summary, chevron);

      const details = document.createElement('div');
      details.id = `tt-details-${race.id}`;
      details.hidden = !expanded;
      const targets = document.createElement('div');
      targets.className = 'tt-targets';
      for (const [label, key] of TARGETS) {
        const target = document.createElement('div');
        target.className = 'tt-target';
        const targetLabel = document.createElement('span');
        targetLabel.className = 'tt-target-label';
        targetLabel.textContent = label;
        const value = document.createElement('span');
        value.className = 'tt-target-value';
        value.textContent = race.targets[key] == null ? '—' : formatTime(race.targets[key]);
        target.append(targetLabel, value);
        targets.append(target);
      }

      const actions = document.createElement('div');
      actions.className = 'tt-race-actions';
      const racing = this.active;
      const raceButton = button(racing ? 'Race in progress' : 'Race', 'shop-action', {
        'data-action': 'race', 'data-race-id': race.id
      });
      raceButton.disabled = racing;
      raceButton.setAttribute('aria-label', `Race ${race.name}`);
      const start = button(`Teleport to start · ${race.start.name}`, 'shop-action', {
        'data-action': 'teleport', 'data-race-id': race.id, 'data-endpoint': 'start'
      });
      const finish = button(`Teleport to finish · ${race.finish.name}`, 'shop-action', {
        'data-action': 'teleport', 'data-race-id': race.id, 'data-endpoint': 'finish'
      });
      actions.append(raceButton, start, finish);
      details.append(actions);
      card.append(toggle, targets, details);
      return card;
    });
    this.list.replaceChildren(...cards);
  }

  dispose() {
    this.cancel(null, { silent: true });
    this.clearRaceVisuals();
    this.list?.removeEventListener('click', this.onClick);
    this.popover?.removeEventListener('beforetoggle', this.onBeforeToggle);
    if (this.finishGate) {
      this.finishGate.group.removeFromParent();
      this.finishGate.postGeometry.dispose();
      this.finishGate.beamGeometry.dispose();
      this.finishGate.material.dispose();
    }
    this.updateHud('');
  }
}
