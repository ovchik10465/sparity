import test from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/cli.ts';

const file = [
  JSON.stringify({ event: 'delta', id: 'a1', data: { text: 'hi' } }),
  JSON.stringify({ event: 'done' }),
].join('\n') + '\n';

test('prints filtered records', () => {
  const result = runCli(['stream.log', '--event', 'delta'], () => file);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, '1\tdelta\ta1\t' + JSON.stringify({ text: 'hi' }) + '\n');
  assert.equal(result.stderr, '');
});

test('reports unreadable files', () => {
  const result = runCli(['missing.log'], () => {
    throw new Error('nope');
  });
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /cannot read missing\.log/);
});

test('keeps valid rows and reports parse errors', () => {
  const input = JSON.stringify({ event: 'delta' }) + '\n' + '{\n';
  const result = runCli(['stream.log'], () => input);
  assert.equal(result.exitCode, 1);
  assert.equal(result.stdout, '1\tdelta\t-\t' + JSON.stringify({}) + '\n');
  assert.match(result.stderr, /line 2: invalid json/);
});

test('rejects missing arguments', () => {
  const result = runCli([], () => '');
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /expected one file/);
});
