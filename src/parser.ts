export interface StreamEvent {
  event: string;
  id: string | null;
  data: Record<string, unknown>;
  line: number;
  raw: string;
}

export interface ParseError {
  line: number;
  message: string;
  raw: string;
}

export interface ParseResult {
  records: StreamEvent[];
  errors: ParseError[];
}

export interface ParseOptions {
  event?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseLine(raw: string, line: number): StreamEvent {
  const text = raw.trim();
  if (text.length === 0) {
    throw new Error('empty line');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error('invalid json');
  }

  if (!isRecord(payload)) {
    throw new Error('event must be an object');
  }

  const event = payload.event;
  if (typeof event !== 'string' || event.length === 0) {
    throw new Error('event name is required');
  }

  const idValue = payload.id;
  if (idValue !== undefined && typeof idValue !== 'string') {
    throw new Error('id must be a string');
  }

  const dataValue = payload.data ?? {};
  if (!isRecord(dataValue)) {
    throw new Error('data must be an object');
  }

  return {
    event,
    id: idValue ?? null,
    data: dataValue,
    line,
    raw,
  };
}

export function parseStream(text: string, options: ParseOptions = {}): ParseResult {
  const records: StreamEvent[] = [];
  const errors: ParseError[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((raw, index) => {
    if (raw.trim().length === 0) {
      return;
    }

    try {
      const record = parseLine(raw, index + 1);
      if (options.event && record.event !== options.event) {
        return;
      }
      records.push(record);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'invalid event';
      errors.push({ line: index + 1, message, raw });
    }
  });

  return { records, errors };
}

export function formatRecord(record: StreamEvent): string {
  const id = record.id ?? '-';
  return `${record.line}\t${record.event}\t${id}\t${JSON.stringify(record.data)}`;
}
