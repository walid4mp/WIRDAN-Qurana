import { api, ApiError, saveSession, useSession } from './api';
import { alignKhatma, keepRiwaya, pickData, sanitizeData, useStore, type Data } from './store';

type NumMap = Record<string, number>;
const maxMap = (a: NumMap = {}, b: NumMap = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] ?? 0, b[k]); return o; };
const byId = <T>(a: T[] = [], b: T[] = [], id: (x: T) => string, join?: (x: T, y: T) => T) => { const m = new Map(a.map((x) => [id(x), x])); for (const y of b) { const x = m.get(id(y)); m.set(id(y), x ? (join ? join(x, y) : x) : y); } return [...m.values()]; };
/** Conflict resolution: progress from both devices is kept; preferences of this device win. */
export function mergeData(l: Data, r: Data): Data {
  const days = <T extends object>(a: Record<string, T> = {}, b: Record<string, T> = {}, j: (x: T, y: T) => T) => { const o = { ...a }; for (const k in b) o[k] = o[k] ? j(o[k], b[k]) : b[k]; return o; };
  const xpLog = maxMap(l.xpLog, r.xpLog);
  return {
    ...l, onboarded: true,
    settings: { ...r.settings, ...l.settings, ...keepRiwaya(l.settings, r.settings) },
    alarms: byId(l.alarms, r.alarms, (x) => x.id),
    lastRead: !l.lastRead || (r.lastRead && r.lastRead.at > l.lastRead.at) ? r.lastRead : l.lastRead,
    bookmarks: byId(l.bookmarks, r.bookmarks, (x) => `${x.ayah}:${x.w ?? ''}`),
    khatmas: byId(l.khatmas, r.khatmas, (x) => x.id, (x, y) => { const z = alignKhatma(y, x.riwaya ?? 'hafs'); return z.read > x.read ? z : x; }),
    adhkar: days(l.adhkar, r.adhkar, maxMap), adhkarFav: [...new Set([...l.adhkarFav, ...(r.adhkarFav ?? [])])],
    prayerLog: days(l.prayerLog, r.prayerLog, (x, y) => ({ ...y, ...x })), fasting: { ...r.fasting, ...l.fasting }, taraweeh: { ...r.taraweeh, ...l.taraweeh },
    quiz: { answered: Math.max(l.quiz.answered, r.quiz?.answered ?? 0), correct: Math.max(l.quiz.correct, r.quiz?.correct ?? 0), exams: maxMap(l.quiz.exams, r.quiz?.exams), daily: maxMap(l.quiz.daily, r.quiz?.daily), weekly: maxMap(l.quiz.weekly, r.quiz?.weekly), seen: [...new Set([...l.quiz.seen, ...(r.quiz?.seen ?? [])])].slice(-500) },
    challenges: days(l.challenges, r.challenges, (x, y) => (Object.keys(y.log).length > Object.keys(x.log).length ? y : x)),
    customChallenges: byId(l.customChallenges, r.customChallenges, (x) => x.id), ramadanTasks: { ...r.ramadanTasks, ...l.ramadanTasks },
    xpLog, xp: Object.values(xpLog).reduce((a, b) => a + b, 0), xpKeys: { ...r.xpKeys, ...l.xpKeys }, achievements: { ...l.achievements, ...r.achievements },
    pagesLog: maxMap(l.pagesLog, r.pagesLog), cards: byId(l.cards, r.cards, (x) => x.id), readInbox: [...new Set([...l.readInbox, ...(r.readInbox ?? [])])],
  };
}
/** The account keeps the place to about one kilometre; the exact position stays on the device. */
export const outgoing = (d: Data): Data => { const l = d.settings.location; const r = (n: number) => Math.round(n * 100) / 100; return l ? { ...d, settings: { ...d.settings, location: { ...l, lat: r(l.lat), lon: r(l.lon) } } } : d; };
let applying = false; let timer: ReturnType<typeof setTimeout> | undefined; let busy: Promise<void> | null = null;
/** Location and notification switches belong to a device, not to the account. The riwaya follows the account only when it was chosen by hand there and not here. */
const adopt = (r: Data) => { const s = useStore.getState().settings; applying = true; useStore.getState().replaceAll({ ...r, onboarded: true, settings: { ...s, ...r.settings, notifications: s.notifications, location: s.location ?? r.settings.location, ...keepRiwaya(s, r.settings) } }); useStore.getState().alignKhatmas(); applying = false; };
export function syncNow(): Promise<void> {
  // Checked first: returning early inside the block below would leave a finished promise in `busy` for good.
  if (!useSession.getState().user) return Promise.resolve();
  busy ??= (async () => {
    try {
      for (let i = 0; i < 3; i++) {
        const { version, dirty } = useSession.getState();
        const remote = await api('GET', '/sync');
        const theirs = remote.data ? sanitizeData(remote.data) : null;
        if (theirs && remote.version !== version) adopt(dirty ? mergeData(pickData(useStore.getState()), theirs) : theirs);
        else if (!dirty) { await saveSession({ lastSync: new Date().toISOString() }); return; }
        if (remote.data && remote.version !== version && !dirty) { await saveSession({ version: remote.version, lastSync: new Date().toISOString() }); return; }
        useSession.setState({ dirty: false });
        try { const r = await api('PUT', '/sync', { baseVersion: remote.version, data: outgoing(pickData(useStore.getState())) }); await saveSession({ version: r.version, lastSync: new Date().toISOString() }); return; }
        catch (e) { useSession.setState({ dirty: true }); if (!(e instanceof ApiError && e.status === 409)) throw e; }
      }
    } finally { busy = null; }
  })();
  return busy;
}
export function watchForSync() {
  return useStore.subscribe(() => {
    if (applying || !useSession.getState().user) return;
    if (!useSession.getState().dirty) void saveSession({ dirty: true });
    clearTimeout(timer); timer = setTimeout(() => { syncNow().catch(() => {}); }, 8000);
  });
}
