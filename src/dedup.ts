export class DedupEngine {
  private readonly ttlMs: number;
  private readonly seen = new Map<string, number>();

  constructor(ttlMs: number) {
    this.ttlMs = ttlMs;
  }

  shouldSend(key: string): boolean {
    const now = Date.now();
    const prev = this.seen.get(key);

    if (this.seen.size > 100) {
      for (const [existingKey, timestamp] of this.seen.entries()) {
        if (now - timestamp > this.ttlMs) {
          this.seen.delete(existingKey);
        }
      }
    }

    if (prev !== undefined && now - prev <= this.ttlMs) {
      return false;
    }

    this.seen.set(key, now);
    return true;
  }
}
