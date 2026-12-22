import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, periods, intervals, queryFor, pieSlices, toLocalInput } from '../src/lib/entities/analytics.ts';

test('rolling profiles preserve an exact seven days across DST and recalculate at refresh', () => {
  const now = Date.parse('2026-03-30T00:15:12.123Z');
  const settings = defaults();
  const first = queryFor(settings, now);
  assert.equal(first.from, '2026-03-23T00:15:12.123Z');
  assert.equal(first.intervalMinutes, 360);
  assert.equal(queryFor(settings, now + 60000).to, '2026-03-30T00:16:12.123Z');
  assert.equal(settings.from, undefined);
  for (const [period, duration] of Object.entries(periods)) {
    for (const intervalMinutes of [0, ...intervals]) {
      const request = queryFor({ ...settings, period: /** @type {keyof typeof periods} */ (period), intervalMinutes }, now);
      assert.equal(Date.parse(request.to) - Date.parse(request.from), duration * 60000);
      assert.ok(Math.ceil(duration / request.intervalMinutes) <= 180);
      if (intervalMinutes && duration <= 180 * intervalMinutes) assert.equal(request.intervalMinutes, intervalMinutes);
    }
  }
});

test('custom ranges remain fixed and reject reversed, missing and overly long ranges', () => {
  const settings = { ...defaults(), period: /** @type {const} */ ('custom'), from: '2026-12-01T10:00:00.000Z', to: '2026-12-01T11:00:00.000Z' };
  const request = queryFor(settings);
  assert.equal(request.from, settings.from);
  assert.equal(request.to, settings.to);
  assert.equal(new Date(toLocalInput(settings.from)).toISOString(), settings.from);
  for (const from of [undefined, 'invalid', settings.to, '2026-01-01T00:00Z']) {
    assert.throws(() => queryFor({ ...settings, from }), /90 days/);
  }
});

test('profile presentation choices do not affect the shared query or duplicate group labels', () => {
  const settings = { ...defaults(), groupBy: /** @type {const} */ ('pipelineId'), level: 'INFO', filter: 'service==api', pipelineId: 'p',
    text: 'sample', selectedGroups: ['missing'], hiddenLevels: ['INFO'] };
  const request = queryFor(settings);
  assert.equal(request.filter, settings.filter);
  assert.equal(request.level, 'INFO');
  assert.equal(request.text, 'sample');
  assert.equal(request.pipelineId, 'p');
  assert.equal(request.groupBy, 'pipelineId');
  assert.ok(!('selectedGroups' in request || 'hiddenLevels' in request));
  const result = { groups: [{ label: 'p', count: 10 }, { label: 'others', count: 4 }, { label: null, count: 2 }],
    total: 17, otherCount: 1, histogram: [] };
  const slices = pieSlices(result, settings.groupBy, new Map([['p', 'Orders']]));
  assert.equal(slices[0].label, 'Orders');
  assert.deepEqual(slices.map(slice => slice.key), ['value:p', 'value:others', 'missing', 'others']);
  assert.equal(slices.reduce((sum, item) => sum + item.count, 0), 17);
});
