/** Prosty licznik w oknie czasowym, osobno dla każdego klucza (adresu IP). */
export class Limiter {
  private hits = new Map<string, { count: number; until: number }>();
  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  blocked(key: string): boolean {
    const h = this.hits.get(key);
    return !!h && h.until > Date.now() && h.count >= this.max;
  }

  hit(key: string) {
    const now = Date.now();
    const h = this.hits.get(key);
    if (h && h.until > now) h.count++;
    else this.hits.set(key, { count: 1, until: now + this.windowMs });
  }

  sweep() {
    const now = Date.now();
    for (const [k, h] of this.hits) if (h.until <= now) this.hits.delete(k);
  }
}
