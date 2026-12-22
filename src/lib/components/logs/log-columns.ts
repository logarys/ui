import type { LogEntry } from '#lib/entities/log-entry.ts';

export type LogRow = Map<string, string>;

const baseColumns = ['timestamp', 'level', 'source', 'message'];
// Avoid building a huge grid on arrival when every producer uses different keys.
// Keep every field available to the filters and to Show all columns.
const initialFields = 32;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function messageFields(message: unknown): Record<string, unknown> | undefined {
  if (isRecord(message)) return message;
  if (typeof message !== 'string' || !message.trimStart().startsWith('{')) return;
  try {
    const parsed: unknown = JSON.parse(message);
    if (isRecord(parsed)) return parsed;
  } catch {
    // A plain log line can also start with a brace.
  }
}

function cell(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value) ?? '';
}

export function buildLogTable(logs: LogEntry[]) {
  const fields = new Set<string>();

  const rows = logs.map((log) => {
    const row: LogRow = new Map();
    const message = messageFields(log.message);
    row.set('timestamp', log.timestamp);
    row.set('level', log.level);
    row.set('source', log.source ?? '');
    row.set('message', cell(message && Object.hasOwn(message, 'message') ? message.message : log.message));
    row.set('context', cell(log.context));

    // Current pipelines put parsed fields in context.extra. Older records can
    // contain the JSON document in message itself. Never read the raw payload.
    function addFields(source: string, values: unknown) {
      if (!isRecord(values)) return;
      for (const [key, value] of Object.entries(values)) {
        if (source === 'message' && key === 'message') continue;
        const id = `${source}.${key}`;
        // Avoid redundant columns when every value repeats a normalized field.
        if (!baseColumns.includes(key) || row.get(key) !== value) fields.add(id);
        row.set(id, cell(value));
      }
    }

    addFields('message', message);
    addFields('extra', log.context?.extra);
    return row;
  });

  const columns = [...baseColumns, ...fields, 'context'];
  const initial = fields.size > initialFields
    ? [...columns.slice(0, baseColumns.length + initialFields), 'context']
    : columns;
  return { columns, initial, rows };
}

export function filterRows(rows: LogRow[], filters: ReadonlyMap<string, string>): LogRow[] {
  if (!filters.size) return rows;
  const terms = Array.from(filters, ([key, text]) => [key, text.toLowerCase()] as const);
  return rows.filter(row => terms.every(([key, term]) => row.get(key)?.toLowerCase().includes(term)));
}
