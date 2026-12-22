export const periods = { '1h': 60, '6h': 360, '24h': 1440, '7d': 10080, '30d': 43200, '90d': 129600 };
export const intervals = [1, 5, 15, 30, 60, 180, 360, 720, 1440];
export const dimensions = {
  level: 'Level', source: 'Source', service: 'Service', environment: 'Environment',
  host: 'Host', pipelineId: 'Pipeline', errorType: 'Error type', errorCode: 'Error code'
};

export interface Settings {
  period: keyof typeof periods | 'custom';
  from?: string;
  to?: string;
  intervalMinutes: number;
  groupBy: keyof typeof dimensions;
  pipelineId: string;
  level: string;
  text: string;
  filter: string;
  hiddenLevels: string[];
  selectedGroups: string[];
}

export interface AnalyticsProfile {
  id: string;
  name: string;
  settings: Settings;
}

export interface AnalyticsResult {
  total: number;
  histogram: { index: number; level: string; count: number }[];
  groups: { label: string | null; count: number }[];
  otherCount: number;
}

export function defaults(): Settings {
  return {
    period: '7d', intervalMinutes: 0, groupBy: 'level', text: '', pipelineId: '',
    level: '', filter: '', hiddenLevels: [], selectedGroups: []
  };
}

export function intervalLabel(minutes: number) {
  return minutes < 60 ? minutes + ' min' : minutes === 1440 ? '1 day' : minutes / 60 + ' h';
}

export function toLocalInput(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function queryFor(settings: Settings, now = Date.now()) {
  const { period, groupBy, text, pipelineId, level, filter } = settings;
  const to = period === 'custom' ? Date.parse(settings.to ?? '') : now;
  const from = period === 'custom' ? Date.parse(settings.from ?? '') : to - periods[period] * 60000;
  const duration = (to - from) / 60000;
  if (!(duration > 0) || duration > periods['90d']) {
    throw new Error('Choose a start before the end and a range of up to 90 days.');
  }
  const available = intervals.filter(minutes => duration <= 180 * minutes);
  const automatic = available.find(minutes => duration <= 48 * minutes) ?? 1440;
  const intervalMinutes = available.includes(settings.intervalMinutes) ? settings.intervalMinutes : automatic;
  return {
    from: new Date(from).toISOString(), to: new Date(to).toISOString(), intervalMinutes,
    groupBy, text: text || undefined, pipelineId: pipelineId || undefined,
    level: level || undefined, filter: filter || undefined
  };
}

export type AnalyticsQuery = ReturnType<typeof queryFor>;

const number = new Intl.NumberFormat();
export const formatCount = (value: number) => number.format(value);
export const palette = ['#38bdf8', '#2dd4bf', '#a78bfa', '#fbbf24', '#fb7185', '#818cf8',
  '#a3e635', '#f0abfc', '#fb923c', '#67e8f9'];
const colors = new Map(Object.entries({
  TRACE: '#94a3b8', DEBUG: '#2dd4bf', INFO: '#38bdf8', NOTICE: '#818cf8',
  WARN: '#fbbf24', WARNING: '#fbbf24', ERROR: '#fb7185', CRITICAL: '#c084fc', FATAL: '#f97316'
}));

export function levelColor(level: string): string {
  const hash = Array.from(level).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  return colors.get(level) ?? palette[hash % palette.length];
}

export function pieSlices(result: AnalyticsResult, groupBy: Settings['groupBy'], names: Map<string, string>) {
  const groups = result.groups.map(({ label, count }, index) => ({
    key: label === null ? 'missing' : 'value:' + label,
    label: label === null ? 'Missing' : (groupBy === 'pipelineId' && names.get(label)) || label || '(empty)',
    count,
    color: groupBy === 'level' && label ? levelColor(label) : palette[index]
  }));
  if (result.otherCount) {
    groups.push({ key: 'others', label: 'Other groups', count: result.otherCount, color: '#94a3b8' });
  }
  return groups;
}
