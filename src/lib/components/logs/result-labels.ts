export const french = typeof navigator !== 'undefined' && navigator.language.startsWith('fr');

const headers: Record<string, string> = {
  timestamp: french ? 'Horodatage' : 'Timestamp',
  level: french ? 'Niveau' : 'Level',
  source: 'Source',
  message: 'Message',
  context: french ? 'Contexte' : 'Context'
};

export function columnLabel(id: string): string {
  if (Object.hasOwn(headers, id)) return headers[id];
  const field = id.slice(id.indexOf('.') + 1);
  // Qualify names that could be confused with the event's own columns.
  return !field.trim() || Object.hasOwn(headers, field.toLowerCase()) ? id : field;
}

// A message and its context can have different values under the same field name.
export function columnLabels(columns: string[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const id of columns) {
    const name = columnLabel(id);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return new Map(columns.map(id => {
    const name = columnLabel(id);
    return [id, counts.get(name) === 1 ? name : id];
  }));
}
