export function stemKey(stem: string): string {
  return stem.normalize('NFKC').toLowerCase().replace(/^\s*(?:q(?:uestion)?\s*)?\d+[.):]\s+/u, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Word triples reject near-copies while allowing different questions on the same topic.
function shingles(key: string): Set<string> {
  const words = key.split(' ');
  return new Set(words.slice(2).map((word, i) => `${words[i]} ${words[i + 1]} ${word}`));
}

export class SeenStems {
  private exact = new Set<string>();
  private triples: Set<string>[] = [];

  constructor(stems: string[]) {
    for (const stem of stems) this.add(stem);
  }

  has(stem: string): boolean {
    const key = stemKey(stem);
    if (this.exact.has(key)) return true;
    const words = shingles(key);
    return words.size >= 6 && this.triples.some(other => {
      const larger = Math.max(words.size, other.size);
      if (Math.min(words.size, other.size) < larger * 0.72) return false;
      let overlap = 0;
      for (const word of words) if (other.has(word)) overlap++;
      return overlap / (words.size + other.size - overlap) >= 0.72;
    });
  }

  add(stem: string): void {
    const key = stemKey(stem);
    if (this.exact.has(key)) return;
    this.exact.add(key);
    const words = shingles(key);
    if (words.size >= 6) this.triples.push(words);
  }
}
