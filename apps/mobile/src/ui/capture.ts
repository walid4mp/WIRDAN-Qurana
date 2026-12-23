import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Platform, type View } from 'react-native';
import type { ComponentRef, RefObject } from 'react';
import { captureRef } from 'react-native-view-shot';
import { FORMATS, type Format } from './card';
type Ref = RefObject<ComponentRef<typeof View> | null>;
const shot = (ref: Ref, f: Format) => captureRef(ref, { format: 'png', quality: 1, width: 1080, height: Math.round(1080 * FORMATS[f]), result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
export class PhotosDenied extends Error {}
export async function saveCard(ref: Ref, f: Format) {
  if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = await shot(ref, f); a.download = 'wirdan-card.png'; a.click(); return; }
  const p = await requestPermissionsAsync(true); if (!p.granted) throw new PhotosDenied();
  await Asset.create(await shot(ref, f));
}
export async function shareCard(ref: Ref, f: Format) { if (Platform.OS === 'web') return saveCard(ref, f); await Sharing.shareAsync(await shot(ref, f), { mimeType: 'image/png', UTI: 'public.png' }); }
