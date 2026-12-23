import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, ApiError, useSession } from './api';
/** Quiz results wait on the device until the server has accepted them. */
export interface QuizResult { id: string; mode: string; day: string; answers: { id: string; choice: number }[] }
const KEY = 'quiz-results'; let chain: Promise<unknown> = Promise.resolve();
const read = async (): Promise<QuizResult[]> => { try { return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]'); } catch { return []; } };
export function flushResults() { return (chain = chain.then(async () => { if (!useSession.getState().user) return; let q = await read(); while (q.length) { try { await api('POST', '/quiz/results', q[0]); } catch (e) { if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500 || e.status === 401 || e.status === 429) return; } q = q.slice(1); await AsyncStorage.setItem(KEY, JSON.stringify(q)); } }).catch(() => {})); }
export function submitResult(r: QuizResult) { if (!useSession.getState().user) return Promise.resolve(); chain = chain.then(async () => { const q = await read(); await AsyncStorage.setItem(KEY, JSON.stringify([...q, r].slice(-50))); }).catch(() => {}); return flushResults(); }
