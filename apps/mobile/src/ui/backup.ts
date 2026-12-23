import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { pickData, sanitizeData, useStore, type Data } from '../lib/store';
import { todayKey } from '../lib/store';
export async function exportBackup() {
  const text = JSON.stringify({ app: 'wirdan', version: 1, exported: new Date().toISOString(), data: pickData(useStore.getState()) }); const name = `wirdan-backup-${todayKey()}.json`;
  if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); return; }
  const f = new File(Paths.cache, name); if (f.exists) f.delete(); f.create(); f.write(text); await Sharing.shareAsync(f.uri, { mimeType: 'application/json' });
}
export function parseBackup(text: string): Data { const j = JSON.parse(text); const d = j?.app === 'wirdan' ? sanitizeData(j.data) : null; if (!d) throw new Error('bad backup'); return d; }
export async function importBackup(): Promise<Data | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true }); if (r.canceled) return null; const a = r.assets[0];
  return parseBackup(Platform.OS === 'web' ? await (await fetch(a.uri)).text() : await new File(a.uri).text());
}
