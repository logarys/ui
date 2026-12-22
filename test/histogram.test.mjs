import test from 'node:test';
import assert from 'node:assert/strict';
import { histogram } from '../src/lib/components/analytics/histogram.ts';

const rows = [
  { index: 0, level: 'INFO', count: 10 },
  { index: 0, level: 'ERROR', count: 2 },
  { index: 2, level: 'INFO', count: 6 },
  { index: 2, level: 'INFO', count: 3 }
];

test('the histogram keeps gaps and combines counts across partitions', () => {
  const chart = histogram(rows, 4, []);
  assert.deepEqual(chart.buckets.map(bucket => bucket.total), [12, 0, 9, 0]);
  assert.equal(chart.buckets[2].counts.get('INFO'), 9);
  assert.equal(chart.totals.get('INFO'), 19);
  assert.ok(chart.maximum >= 12);
});

test('hidden levels leave the legend intact and rescale the visible bars', () => {
  const chart = histogram(rows, 4, ['INFO']);
  assert.deepEqual(chart.levels, ['INFO', 'ERROR']);
  assert.deepEqual(chart.visible, ['ERROR']);
  assert.deepEqual(chart.buckets.map(bucket => bucket.total), [2, 0, 0, 0]);
  assert.deepEqual(chart.ticks, [0, 1, 2]);
  assert.equal(chart.totals.get('INFO'), 19);

  const allHidden = histogram(rows, 4, ['INFO', 'ERROR']);
  assert.deepEqual(allHidden.visible, []);
  assert.deepEqual(allHidden.levels, chart.levels);
});

test('arbitrary level names are data, and the scale contains only whole counts', () => {
  for (const count of [1, 3, 5, 42, 100, 8_000_001]) {
    const chart = histogram([{ index: 0, level: '__proto__', count }], 1, []);
    assert.equal(chart.buckets[0].counts.get('__proto__'), count);
    assert.ok(chart.maximum >= count);
    assert.ok(chart.ticks.length <= 5 && chart.ticks.every(Number.isInteger));
  }
});
