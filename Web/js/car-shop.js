import { TIME_TRIAL_CAR_PRICES } from './time-trial-progress.js';

const PRODUCTS = Object.freeze([
  { kind: 'sports', name: 'Sports', note: 'Your starter car · balanced handling' },
  { kind: 'coupe', name: 'Coupe', note: 'Quick steering · balanced grip' },
  { kind: 'muscle', name: 'Muscle', note: 'Strong acceleration · loose in corners' },
  { kind: 'gt', name: 'GT', note: 'High speed · steady at speed' },
  { kind: 'roadster', name: 'Roadster', note: 'Light body · agile steering' },
  { kind: 'supercar', name: 'Supercar', note: 'Highest speed and cornering grip' }
]);

const productByKind = new Map(PRODUCTS.map((product) => [product.kind, product]));
const money = (cents) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2
}).format(cents / 100);

export class CarShop {
  constructor({ progress, getMode, getCar, getLook, restyleCar, savePlayerState, notice = () => {}, raceActive = () => false }) {
    this.progress = progress;
    this.getMode = getMode;
    this.getCar = getCar;
    this.getLook = getLook;
    this.restyleCar = restyleCar;
    this.savePlayerState = savePlayerState;
    this.notice = notice;
    this.raceActive = raceActive;
    this.popover = document.getElementById('car-shop-popover');
    this.balanceEl = document.getElementById('car-shop-balance');
    this.list = document.getElementById('car-shop-list');
    this.onClick = (event) => this.handleClick(event);
    this.onBeforeToggle = (event) => {
      if (event.newState === 'open') this.render();
    };
    this.list?.addEventListener('click', this.onClick);
    this.popover?.addEventListener('beforetoggle', this.onBeforeToggle);
    this.render();
  }

  open() {
    this.render();
    if (this.popover && !this.popover.matches(':popover-open')) this.popover.showPopover();
  }

  buy(kind) {
    if (this.raceActive()) {
      this.notice('Finish the active race before buying a car.');
      return { ok: false, reason: 'race-active', snapshot: this.progress.snapshot() };
    }
    const product = productByKind.get(kind);
    if (!product || kind === 'sports') return { ok: false, reason: 'unknown-car', snapshot: this.progress.snapshot() };
    const result = this.progress.purchase(kind);
    if (!result.ok) {
      this.notice(result.reason === 'insufficient-funds' ? 'Not enough cash for this car.' : 'Car purchase could not be saved.');
      this.render();
      return result;
    }
    this.notice(`${product.name} added to your garage.`);
    this.render();
    return result;
  }

  equip(kind) {
    const product = productByKind.get(kind);
    if (!product || !this.progress.owns(kind)) return false;
    if (this.raceActive()) { this.notice('Finish the active race before changing cars.'); return false; }
    const reason = this.equipBlockReason(kind);
    if (reason) { this.notice(reason); return false; }

    const look = this.getCurrentLook() || {};
    this.restyleCar({ kind, hex: look.hex ?? 0xffcb05, style: look.style ?? 0 });
    this.savePlayerState();
    this.notice(`${product.name} equipped.`);
    this.render();
    return true;
  }

  getCurrentLook() {
    return this.getLook?.() || this.getCar()?.carLook || this.getCar()?.look || null;
  }

  equipBlockReason(kind) {
    if (!this.progress.owns(kind)) return 'Buy this car before equipping it.';
    if (this.getMode() !== 'car') return 'Get in your car to equip a car.';
    const car = this.getCar();
    if (!car) return 'Your car is not available right now.';
    if (Math.abs(car.speed ?? Infinity) >= 0.1) return 'Stop the car before equipping another one.';
    if (car.airborne === true) return 'Land the car before equipping another one.';
    if (car.tumble) return 'Wait until the car has recovered before equipping another one.';
    if (car.train || car.trailer || car.rig || car.machine) return 'Leave the train or machine before equipping another car.';
    const look = this.getCurrentLook();
    if (look?.kind === kind) return 'This car is already equipped.';
    return null;
  }

  handleClick(event) {
    const action = event.target.closest('[data-shop-action]');
    if (!action || !this.list?.contains(action)) return;
    if (action.dataset.shopAction === 'buy') this.buy(action.dataset.kind);
    if (action.dataset.shopAction === 'equip') this.equip(action.dataset.kind);
  }

  render() {
    if (!this.progress || !this.list || !this.balanceEl) return;
    const snapshot = this.progress.snapshot();
    const owned = new Set(snapshot.ownedCars);
    const currentKind = this.getCurrentLook()?.kind;
    this.balanceEl.replaceChildren();
    const label = document.createElement('span');
    label.textContent = 'Wallet balance';
    const value = document.createElement('strong');
    value.textContent = money(snapshot.walletCents);
    this.balanceEl.append(label, value);

    const products = PRODUCTS.map((product) => {
      const isOwned = owned.has(product.kind);
      const isEquipped = currentKind === product.kind;
      const cost = product.kind === 'sports' ? null : TIME_TRIAL_CAR_PRICES[product.kind];
      const row = document.createElement('article');
      row.className = 'shop-product';
      const copy = document.createElement('div');
      const name = document.createElement('span');
      name.className = 'shop-product-name';
      name.textContent = product.name;
      const note = document.createElement('span');
      note.className = 'shop-product-note';
      note.textContent = product.note;
      const priceStatus = document.createElement('span');
      priceStatus.className = 'shop-product-cost';
      priceStatus.textContent = isOwned ? 'Owned' : money(cost);
      copy.append(name, note, priceStatus);

      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'shop-action';
      if (!isOwned) {
        action.textContent = `Buy ${money(cost)}`;
        action.dataset.shopAction = 'buy';
        action.dataset.kind = product.kind;
        action.disabled = this.raceActive() || snapshot.walletCents < cost;
        if (snapshot.walletCents < cost) action.title = `Need ${money(cost - snapshot.walletCents)} more`;
      } else {
        action.textContent = isEquipped ? 'Equipped' : 'Equip';
        action.dataset.shopAction = 'equip';
        action.dataset.kind = product.kind;
        action.disabled = isEquipped || Boolean(this.equipBlockReason(product.kind));
        if (!isEquipped) action.title = this.equipBlockReason(product.kind) || '';
      }
      row.append(copy, action);
      return row;
    });
    this.list.replaceChildren(...products);
  }

  dispose() {
    this.list?.removeEventListener('click', this.onClick);
    this.popover?.removeEventListener('beforetoggle', this.onBeforeToggle);
  }
}
