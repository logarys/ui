export interface HistogramRow {
  index: number;
  level: string;
  count: number;
}

export function histogram(rows: HistogramRow[], size: number, hiddenLevels: string[]) {
  const totals = new Map<string, number>();
  const buckets = Array.from({ length: size }, () => ({
    total: 0,
    counts: new Map<string, number>()
  }));
  for (const { index, level, count } of rows) {
    const bucket = buckets[index];
    if (!bucket) continue;
    totals.set(level, (totals.get(level) ?? 0) + count);
    bucket.counts.set(level, (bucket.counts.get(level) ?? 0) + count);
  }

  // Keep the legend and stack order stable as individual series are toggled.
  const levels = [...totals.keys()].sort((a, b) => totals.get(b)! - totals.get(a)! || a.localeCompare(b));
  const visible = levels.filter(level => !hiddenLevels.includes(level));
  for (const bucket of buckets) {
    for (const level of visible) bucket.total += bucket.counts.get(level) ?? 0;
  }

  const peak = Math.max(1, ...buckets.map(bucket => bucket.total));
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, peak / 4)));
  const step = [1, 2, 2.5, 5, 10].map(n => n * unit)
    .find(n => Number.isInteger(n) && n * 4 >= peak)!;
  const ticks = Array.from({ length: Math.ceil(peak / step) + 1 }, (_, i) => i * step);
  return { buckets, levels, visible, totals, ticks, maximum: ticks[ticks.length - 1] };
}
