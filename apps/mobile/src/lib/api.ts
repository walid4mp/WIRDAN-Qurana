import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { fetchTimeout } from './weather';

/** Empty when no backend has been deployed: the app then runs fully in local mode. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export const hasServer = API_URL !== '';
export interface User { id: string; email: string; name: string; showOnBoard: boolean }
interface Session { user: User | null; access: string | null; refresh: string | null; version: number; dirty: boolean; lastSync: string | null; ready: boolean }
export const useSession = create<Session>(() => ({ user: null, access: null, refresh: null, version: 0, dirty: false, lastSync: null, ready: false }));

const KEY = 'wirdan.session';
/* Tokens live in the Keychain / Keystore on devices. */
const box = Platform.OS === 'web'
  ? { get: () => AsyncStorage.getItem(KEY), set: (v: string) => AsyncStorage.setItem(KEY, v), del: () => AsyncStorage.removeItem(KEY) }
  : { get: () => SecureStore.getItemAsync(KEY), set: (v: string) => SecureStore.setItemAsync(KEY, v), del: () => SecureStore.deleteItemAsync(KEY) };
export async function loadSession() { try { const v = JSON.parse((await box.get()) ?? 'null'); if (v) useSession.setState(v); } catch { /* corrupted session = signed out */ } useSession.setState({ ready: true }); }
export async function saveSession(p: Partial<Session>) { useSession.setState(p); const { user, access, refresh, version, dirty, lastSync } = useSession.getState(); if (user) await box.set(JSON.stringify({ user, access, refresh, version, dirty, lastSync })); else await box.del(); }
export const clearSession = () => saveSession({ user: null, access: null, refresh: null, version: 0, dirty: false, lastSync: null });

export class ApiError extends Error { constructor(public status: number, public code: string, public body?: any) { super(code); } }
async function raw(method: string, path: string, body?: unknown, token?: string | null) {
  if (!hasServer) throw new ApiError(0, 'no_server');
  let r: Response;
  try { r = await fetchTimeout(`${API_URL}/v1${path}`, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined }, 75000); /* small hosts sleep when idle and take about a minute to wake */ }
  catch { throw new ApiError(0, 'network'); }
  const j = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(r.status, j?.error ?? 'error', j);
  return j;
}
let refreshing: Promise<void> | null = null;
async function renew() {
  refreshing ??= (async () => {
    try { const j = await raw('POST', '/auth/refresh', { refresh: useSession.getState().refresh }); await saveSession({ access: j.access, refresh: j.refresh }); }
    catch (e) { if (e instanceof ApiError && e.status === 401) await clearSession(); throw e; }
    finally { refreshing = null; }
  })();
  return refreshing;
}
export async function api(method: string, path: string, body?: unknown): Promise<any> {
  const { access } = useSession.getState();
  try { return await raw(method, path, body, access); }
  catch (e) { if (e instanceof ApiError && e.status === 401 && useSession.getState().refresh) { await renew(); return raw(method, path, body, useSession.getState().access); } throw e; }
}
export async function signIn(kind: 'login' | 'register', p: { email: string; password: string; name?: string }) { const j = await raw('POST', `/auth/${kind}`, p); await saveSession({ user: j.user, access: j.access, refresh: j.refresh, version: 0, dirty: true }); }
export async function resetPassword(p: { email: string; code: string; password: string }) { await raw('POST', '/auth/reset', p); }
export async function signOut() { const { refresh } = useSession.getState(); await clearSession(); if (refresh) raw('POST', '/auth/logout', { refresh }).catch(() => {}); }
