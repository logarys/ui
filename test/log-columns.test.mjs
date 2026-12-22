import assert from 'node:assert/strict';
import test from 'node:test';
import { columnLabels } from '../src/lib/components/logs/result-labels.ts';
import { buildLogTable, filterRows } from '../src/lib/components/logs/log-columns.ts';

const log = {
  timestamp: '2026-12-22T11:23:00Z',
  level: 'INFO',
  source: 'backend',
  message: 'Order approved'
};

test('discover columns across JSON messages and parsed event metadata without changing the source', () => {
  const purchase = {
    ...log,
    message: JSON.stringify({ message: 'Payment accepted', domain: 'checkout', data: { id: 33 } }),
    context: { service: 'api', extra: { file: 'order.ts', success: false, count: 0 } }
  };
  const { columns, rows } = buildLogTable([log, purchase, { ...log, message: '{"email":null}' }]);
  assert.deepEqual(columns, ['timestamp', 'level', 'source', 'message', 'message.domain',
    'message.data', 'extra.file', 'extra.success', 'extra.count', 'message.email', 'context']);
  assert.equal(rows[0].get('message'), 'Order approved');
  assert.equal(rows[0].has('extra.file'), false);
  assert.equal(rows[1].get('message'), 'Payment accepted');
  assert.equal(rows[1].get('message.data'), '{"id":33}');
  assert.equal(rows[1].get('extra.success'), 'false');
  assert.equal(rows[1].get('extra.count'), '0');
  assert.equal(rows[1].get('context'), JSON.stringify(purchase.context));
  assert.equal(rows[2].get('message.email'), 'null');
});

test('plain text, redacted values, arrays and malformed JSON remain readable', () => {
  const messages = ['{malformed', '[]', 'a b c', '[redacted]', '<b>text</b>'];
  const { rows, columns } = buildLogTable(messages.map(message => ({ ...log, message })));
  assert.deepEqual(rows.map(row => row.get('message')), messages);
  assert.deepEqual(columns, ['timestamp', 'level', 'source', 'message', 'context']);
});

test('column keys cannot overwrite base columns, metadata or object properties', () => {
  const { columns, rows: [row] } = buildLogTable([{
    ...log,
    message: '{"level":"warning","file":"event.ts","__proto__":"text","constructor":42}',
    context: { extra: { file: 'other.ts' } }
  }]);
  const labels = columnLabels(columns);
  assert.equal(labels.get('message.file'), 'message.file');
  assert.equal(labels.get('extra.file'), 'extra.file');
  assert.equal(labels.get('message.level'), 'message.level');
  assert.equal(row.get('level'), 'INFO');
  assert.equal(row.get('message.level'), 'warning');
  assert.equal(row.get('message.file'), 'event.ts');
  assert.equal(row.get('extra.file'), 'other.ts');
  assert.equal(row.get('message.__proto__'), 'text');
  assert.equal(row.get('message.constructor'), '42');
});

test('match literal case-insensitive substrings across all selected columns, including nested context', () => {
  const { rows } = buildLogTable([
    { ...log, context: { extra: { file: 'order.ts', data: { path: '/Shop?x=[1]' } } } },
    { ...log, context: { extra: { file: 'order.ts', data: { path: '/user' } } } },
    log
  ]);
  const filters = new Map([['extra.file', 'DER.TS']]);
  assert.deepEqual(filterRows(rows, filters), rows.slice(0, 2));
  filters.set('context', 'SHOP?x=[1]');
  for (const [id, term] of [['timestamp', '12-22'], ['level', 'inf'], ['source', 'ack'], ['message', 'PROV']]) {
    filters.set(id, term);
    assert.deepEqual(filterRows(rows, filters), [rows[0]]);
  }
  filters.set('message.unknown', 'no match');
  assert.deepEqual(filterRows(rows, filters), []);
  filters.clear();
  assert.equal(filterRows(rows, filters), rows);
});

test('a very wide event initially renders a subset and keeps every column available', () => {
  const fields = Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, i]));
  const message = JSON.stringify({ message: 'large', ...fields });
  const { columns, initial, rows } = buildLogTable([{ ...log, message }]);
  assert.ok(initial.length < columns.length);
  assert.equal(initial.at(-1), 'context');
  assert.equal(columns.length, 205);
  assert.equal(rows[0].get('message'), 'large');
  assert.equal(rows[0].get('message.k199'), '199');
  assert.deepEqual(filterRows(rows, new Map([['message.k199', '199']])), rows);
});

test('only omit a repeated normalized field if every provided value matches', () => {
  const first = { ...log, context: { extra: { source: 'backend' } } };
  const second = { ...log, context: { extra: { source: 'worker' } } };
  assert.ok(!buildLogTable([first]).columns.includes('extra.source'));
  const { columns, rows } = buildLogTable([first, second]);
  assert.ok(columns.includes('extra.source'));
  assert.equal(rows[0].get('extra.source'), 'backend');
});
