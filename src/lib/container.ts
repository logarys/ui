import 'reflect-metadata';
import { Container } from 'small-type-dependency-injection';

import { HttpClient } from '#lib/services/api/http-client.ts';
import { LogsApi } from '#lib/services/api/logs-api.ts';
import { AnalyticsApi } from '#lib/services/api/analytics-api.ts';
import { PipelineApi } from '#lib/services/api/pipeline-api.ts';
import { AuthApi } from '#lib/services/api/auth-api.ts';
import { UsersApi } from '#lib/services/api/users-api.ts';

/**
 * Shared application services.
 *
 * The DI container is kept available for future services, but the HTTP/API
 * services are created explicitly because the browser build does not always
 * preserve constructor metadata in a reliable way.
 */
export const container = new Container();

export const httpClient = new HttpClient();
export const pipelineApi = new PipelineApi(httpClient);
export const logsApi = new LogsApi(httpClient);
export const analyticsApi = new AnalyticsApi(httpClient);
export const authApi = new AuthApi(httpClient);
export const usersApi = new UsersApi(httpClient);

container.bindValue(HttpClient, httpClient);
container.bindValue(PipelineApi, pipelineApi);
container.bindValue(LogsApi, logsApi);
container.bindValue(AnalyticsApi, analyticsApi);
container.bindValue(AuthApi, authApi);
container.bindValue(UsersApi, usersApi);
