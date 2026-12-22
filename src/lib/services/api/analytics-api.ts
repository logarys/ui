import type { AnalyticsProfile, AnalyticsQuery, AnalyticsResult } from '#lib/entities/analytics.ts';
import { apiUrl } from './api-endpoints';
import { createApiRequestError } from './api-error';
import type { HttpClient } from './http-client';

const profiles = '/users/me/analytics-profiles';

export class AnalyticsApi {
  constructor(private readonly http: HttpClient) {}

  async analyze(query: AnalyticsQuery): Promise<AnalyticsResult> {
    const response = await this.http.post<AnalyticsResult>(apiUrl('/logs/analytics'), query);
    if (!response.isOk()) throw createApiRequestError(response, 'Unable to analyze logs');
    if (!response.data || !Array.isArray(response.data.histogram) || !Array.isArray(response.data.groups)) {
      throw new Error('Invalid analytics response');
    }
    return response.data;
  }

  async listProfiles(): Promise<AnalyticsProfile[]> {
    const response = await this.http.get<{ profiles: AnalyticsProfile[] }>(apiUrl(profiles));
    if (!response.isOk() || !Array.isArray(response.data?.profiles)) {
      throw createApiRequestError(response, 'Unable to load analysis profiles');
    }
    return response.data.profiles;
  }

  async saveProfile(data: Omit<AnalyticsProfile, 'id'>, id?: string): Promise<AnalyticsProfile> {
    const response = id
      ? await this.http.put<AnalyticsProfile>(apiUrl(profiles + '/' + encodeURIComponent(id)), data)
      : await this.http.post<AnalyticsProfile>(apiUrl(profiles), data);
    if (!response.isOk() || !response.data?.id) throw createApiRequestError(response, 'Unable to save profile');
    return response.data;
  }

  async removeProfile(id: string) {
    const response = await this.http.delete(apiUrl(profiles + '/' + encodeURIComponent(id)));
    if (!response.isOk()) throw createApiRequestError(response, 'Unable to delete profile');
  }
}
