import { Asset } from 'expo-asset';
import { useI18n } from '../lib/i18n';
import { SOUNDS } from '../lib/notifications';
import { playClip } from '../lib/player';
import type { SoundId } from '../lib/store';
import { Group, IconBtn, Row } from './kit';
export function SoundPicker({ value, onChange }: { value: SoundId; onChange: (s: SoundId) => void }) {
  const { L, P } = useI18n(); return <Group title={L('الصوت', 'Son', 'Sound')}>{SOUNDS.map((s, i) => <Row key={s.id} title={P(s.n)} on={value === s.id} last={i === SOUNDS.length - 1} onPress={() => onChange(s.id)} right={s.asset ? <IconBtn n="play-circle-outline" label={`${L('استماع', 'Écouter', 'Preview')} ${P(s.n)}`} onPress={() => { const a = Asset.fromModule(s.asset!); playClip(a.localUri ?? a.uri); }} /> : undefined} />)}</Group>;
}
