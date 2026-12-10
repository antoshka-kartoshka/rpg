/**
 * Пул объектов для снарядов и частых эффектов.
 * factory создаёт объект, reset переинициализирует его при выдаче.
 */
export class ObjectPool {
  constructor(factory, reset, initial = 0) {
    this.factory = factory; this.reset = reset;
    this.free = []; this.active = new Set();
    for (let i = 0; i < initial; i++) this.free.push(factory());
  }
  obtain(...args) {
    const obj = this.free.pop() ?? this.factory();
    this.reset(obj, ...args);
    this.active.add(obj);
    return obj;
  }
  release(obj) {
    if (!this.active.delete(obj)) return;
    this.free.push(obj);
  }
  releaseAll() { for (const o of [...this.active]) this.release(o); }
  forEach(fn) { for (const o of [...this.active]) fn(o); }
  get size() { return this.active.size; }
}
