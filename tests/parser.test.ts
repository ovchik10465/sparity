import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRecord, parseLine, parseStream } from '../src/parser.ts';

test('parses a complete event', () => {
  const raw = JSON.stringify({ event: 'delta', id: 'a1', data: { text: 'hi' } });
  const record = parseLine(raw, 4);
  assert.equal(record.event, 'delta');
  assert.equal(record.id, 'a1');
  assert.deepEqual(record.data, { text: 'hi' });
  assert.equal(record.line, 4);
});

test('defaults missing id and data', () => {
  const record = parseLine(JSON.stringify({ event: 'done' }), 1);
  assert.equal(record.id, null);
  assert.deepEqual(record.data, {});
});

test('filters by event name', () => {
  const text = [
    JSON.stringify({ event: 'delta', data: { text: 'a' } }),
    JSON.stringify({ event: 'done' }),
    JSON.stringify({ event: 'delta', data: { text: 'b' } }),
  ].join('\n');
  const result = parseStream(text, { event: 'delta' });
  assert.equal(result.records.length, 2);
  assert.equal(result.errors.length, 0);
});

test('collects line errors without dropping valid rows', () => {
  const text = [
    JSON.stringify({ event: 'delta' }),
    '{',
    JSON.stringify({ data: {} }),
  ].join('\n');
  const result = parseStream(text);
  assert.equal(result.records.length, 1);
  assert.equal(result.errors.length, 2);
  assert.equal(result.errors[0].line, 2);
  assert.equal(result.errors[1].message, 'event name is required');
});

test('formats a record as tab separated text', () => {
  const record = parseLine(JSON.stringify({ event: 'delta', id: 'a1', data: { n: 2 } }), 3);
  assert.equal(formatRecord(record), '3\tdelta\ta1\t' + JSON.stringify({ n: 2 }));
});

test('rejects non-string ids', () => {
  assert.throws(
    () => parseLine(JSON.stringify({ event: 'delta', id: 7 }), 1),
    /id must be a string/,
  );
});
