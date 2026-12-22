import { environment } from '#lib/config/environment.ts';
import type { CurrentUser } from '#lib/services/auth/auth.store.ts';
import { HttpClient } from './http-client';
import { createApiRequestError } from './api-error';

export interface LoginResponse {
  user: CurrentUser;
}

export class AuthApi {
  constructor(private readonly httpClient: HttpClient) {}

  async signOut(): Promise<void> {
    const response = await this.httpClient.post(`${environment.apiUrl}/auth/logout`);
    if (!response.isOk() && response.status !== 401) throw createApiRequestError(response, 'Unable to log out');
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await this.httpClient.post<LoginResponse>(`${environment.apiUrl}/auth/session`, {
      email,
      password
    });

    if (!response.isOk() || !response.data) {
      throw createApiRequestError(response, 'Invalid credentials');
    }

    return response.data;
  }
}
