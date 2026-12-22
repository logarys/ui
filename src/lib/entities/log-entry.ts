export type LogLevel = 'trace' | 'debug' | 'info' | 'warning' | 'error' | 'critical';

export interface LogEntry {
  _id?: string;
  pipelineId?: string;
  level: string;
  message: string;
  timestamp: string;
  source?: string;
  context?: Record<string, unknown>;
}

export interface LogSearchParams {
  pipelineId?: string;
  level?: LogLevel | '';
  query?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
}

export interface LogPage {
  items: LogEntry[];
  nextCursor?: string | null;
}

export function recentRange(hours = 24, now = Date.now()): Pick<LogSearchParams, 'from' | 'to'> {
  if (hours === 0) return {};
  return {
    from: new Date(now - hours * 3_600_000).toISOString(),
    to: new Date(now).toISOString()
  };
}
