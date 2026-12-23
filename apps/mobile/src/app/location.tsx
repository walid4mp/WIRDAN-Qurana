import { useRouter } from 'expo-router';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { Note, Screen } from '../ui/kit';
import { LocationPicker } from '../ui/location';
export default function Location() { const { L } = useI18n(); const r = useRouter(); const l = useStore((s) => s.settings.location);
  return <Screen title={L('الموقع', 'Lieu', 'Location')}>{l ? <Note icon="map-marker">{`${l.name} – ${l.tz}`}</Note> : null}<LocationPicker onDone={() => (r.canGoBack() ? r.back() : r.replace('/prayer'))} /></Screen>; }
