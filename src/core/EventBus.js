/**
 * Централизованная шина событий. Системы общаются только через неё,
 * не создавая прямых зависимостей друг от друга.
 */
class EventBusClass {
  constructor() { this.map = new Map(); }
  /** @param {string} ev @param {Function} fn @returns {Function} отписка */
  on(ev, fn) {
    if (!this.map.has(ev)) this.map.set(ev, new Set());
    this.map.get(ev).add(fn);
    return () => this.off(ev, fn);
  }
  once(ev, fn) {
    const wrap = (p) => { this.off(ev, wrap); fn(p); };
    return this.on(ev, wrap);
  }
  off(ev, fn) { this.map.get(ev)?.delete(fn); }
  emit(ev, payload) {
    const set = this.map.get(ev);
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(payload); } catch (e) { console.error(`[EventBus] обработчик "${ev}" упал:`, e); }
    }
  }
  clear() { this.map.clear(); }
}
export const EventBus = new EventBusClass();
