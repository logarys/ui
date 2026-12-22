import { browser } from '$app/env';
import { writable } from 'svelte/store';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  isEnabled: boolean;
  pipelineIds?: string[];
}

// Discard credentials left by older versions. The browser now holds an HttpOnly cookie.
if (browser) {
  try {
    localStorage.removeItem('logarys_token');
    localStorage.removeItem('logarys_user');
  } catch { /* Storage may be disabled by the browser. */ }
}

export const currentUser = writable<CurrentUser | null>(null);
export const updateCurrentUser = currentUser.set;
export function logout(): void {
  currentUser.set(null);
}
