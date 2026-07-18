import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { formatRecord, parseStream } from './parser.ts';

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const USAGE = [
  'Usage: sparity <file> [--event name]',
  '',
  'Reads newline-delimited JSON events and prints tab-separated records.',
  'Exit codes: 0 success, 1 parse errors, 2 usage errors.',
].join('\n');

export function runCli(
  argv: string[],
  readFile: (path: string) => string = (path) => readFileSync(path, 'utf8'),
): CliResult {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: argv,
      options: {
        event: { type: 'string', short: 'e' },
        help: { type: 'boolean', short: 'h' },
      },
      allowPositionals: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid arguments';
    return { exitCode: 2, stdout: '', stderr: `${message}\n${USAGE}\n` };
  }

  if (parsed.values.help) {
    return { exitCode: 0, stdout: `${USAGE}\n`, stderr: '' };
  }

  if (parsed.positionals.length !== 1) {
    return { exitCode: 2, stdout: '', stderr: `expected one file\n${USAGE}\n` };
  }

  const file = parsed.positionals[0];
  let text: string;
  try {
    text = readFile(file);
  } catch {
    return { exitCode: 1, stdout: '', stderr: `cannot read ${file}\n` };
  }

  const event = typeof parsed.values.event === 'string' ? parsed.values.event : undefined;
  const result = parseStream(text, { event });
  const stdout = result.records.map((record) => `${formatRecord(record)}\n`).join('');
  const stderr = result.errors
    .map((error) => `line ${error.line}: ${error.message}\n`)
    .join('');

  return {
    exitCode: result.errors.length > 0 ? 1 : 0,
    stdout,
    stderr,
  };
}

export function main(): void {
  const result = runCli(process.argv.slice(2));
  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  process.exitCode = result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
