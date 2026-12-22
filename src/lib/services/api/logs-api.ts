import { environment } from '#lib/config/environment.ts';
import type { LogPage, LogSearchParams } from '#lib/entities/log-entry.ts';
import { HttpClient } from './http-client';
import { createApiRequestError } from './api-error';

export class LogsApi {
  constructor(private readonly httpClient: HttpClient) {}

  async search(params: LogSearchParams = {}): Promise<LogPage> {
    const response = await this.httpClient.get<LogPage>(`${environment.apiUrl}/logs`, {
      pipelineId: params.pipelineId,
      level: params.level?.toUpperCase(),
      query: params.query,
      from: params.from,
      to: params.to,
      cursor: params.cursor,
      limit: params.limit ?? 100
    });

    if (!response.isOk()) {
      throw createApiRequestError(response, 'Unable to load logs');
    }
    if (!response.data || !Array.isArray(response.data.items)) {
      throw new Error('Invalid log search response');
    }
    return response.data;
  }
}
