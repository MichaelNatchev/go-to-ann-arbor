import { TIME_TRIAL_RACES } from './time-trial-data.js';

const TARGETS = Object.freeze([
  ['Gold', 'goldMs'],
  ['Silver', 'silverMs'],
  ['Bronze', 'bronzeMs']
]);

function formatTime(ms) {
  if (!Number.isSafeInteger(ms) || ms <= 0) return '—';
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1_000);
  const millis = ms % 1_000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

function button(label, className, attributes = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label;
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  return el;
}

export class TimeTrials {
  constructor({ progress, onTeleport, closeMenus = () => {} }) {
    this.progress = progress;
    this.onTeleport = onTeleport;
    this.closeMenus = closeMenus;
    this.popover = document.getElementById('time-trials-popover');
    this.list = document.getElementById('time-trials-list');
    this.expanded = new Set();
    this.onClick = (event) => this.handleClick(event);
    this.onBeforeToggle = (event) => {
      if (event.newState === 'open') this.render();
    };
    this.list?.addEventListener('click', this.onClick);
    this.popover?.addEventListener('beforetoggle', this.onBeforeToggle);
    this.render();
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
    if (action.dataset.action === 'teleport') this.teleportToEndpoint(raceId, action.dataset.endpoint);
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
      const chevron = document.createElement('svg');
      chevron.className = 'tt-race-chevron';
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
      const raceButton = button('Race · available in M3', 'shop-action', { disabled: '' });
      raceButton.setAttribute('aria-label', `Race ${race.name} (available in M3)`);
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
    this.list?.removeEventListener('click', this.onClick);
    this.popover?.removeEventListener('beforetoggle', this.onBeforeToggle);
  }
}
