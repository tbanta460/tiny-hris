// Port of the seeded System.Random compatibility algorithm used by new Random(int).
// Keep this separate from Math.random so C# seeds keep producing the same worlds.
export class DotNetRandom {
  private readonly values = new Array<number>(56).fill(0);
  private nextIndex = 0;
  private nextPrime = 21;
  constructor(seed: number) {
    const subtraction = seed === -2147483648 ? 2147483647 : Math.abs(seed);
    let mj = 161803398 - subtraction;
    this.values[55] = mj;
    let mk = 1;
    for (let i = 1; i < 55; i++) {
      const index = (21 * i) % 55;
      this.values[index] = mk;
      mk = (mj - mk) | 0;
      if (mk < 0) mk += 2147483647;
      mj = this.values[index];
    }
    for (let k = 1; k < 5; k++) {
      for (let i = 1; i < 56; i++) {
        this.values[i] = (this.values[i] - this.values[1 + ((i + 30) % 55)]) | 0;
        if (this.values[i] < 0) this.values[i] += 2147483647;
      }
    }
  }
  private sample() {
    if (++this.nextIndex >= 56) this.nextIndex = 1;
    if (++this.nextPrime >= 56) this.nextPrime = 1;
    let result = (this.values[this.nextIndex] - this.values[this.nextPrime]) | 0;
    if (result === 2147483647) result--;
    if (result < 0) result += 2147483647;
    this.values[this.nextIndex] = result;
    return result;
  }
  nextDouble() { return this.sample() / 2147483647; }
  next(min = 0, max = 2147483647) {
    if (min > max) throw new Error('Min cannot be greater than max.');
    return Math.floor(this.nextDouble() * (max - min)) + min;
  }
  range(min: number, max: number) { return this.next(min, max + 1); }
  pick<T>(items: readonly T[]): T {
    if (!items.length) throw new Error('Cannot pick from an empty pool.');
    return items[this.next(0, items.length)];
  }
  weighted<T>(items: readonly T[], weight: (item: T) => number): T {
    const total = items.reduce((sum, item) => sum + weight(item), 0);
    if (!items.length || total <= 0) throw new Error('Weighted pool must have positive total weight.');
    const roll = this.next(1, total + 1);
    let current = 0;
    for (const item of items) {
      current += weight(item);
      if (roll <= current) return item;
    }
    return items[items.length - 1];
  }
}
export function createSeed(...parts: (string | number)[]) {
  const text = parts.join(':');
  let hash = 23;
  // charCodeAt iterates UTF-16 code units exactly like C# foreach(char).
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return hash;
}
export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
