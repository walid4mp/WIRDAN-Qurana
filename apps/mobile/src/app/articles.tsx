import { useRouter } from 'expo-router';
import { AdSlot } from '../ads';
import { useI18n } from '../lib/i18n';
import { useRemote } from '../lib/remote';
import { useFmt } from '../ui/hooks';
import { Empty, Group, Row, Screen } from '../ui/kit';
export default function Articles() { const { L, P } = useI18n(); const r = useRouter(); const f = useFmt(); const a = useRemote((s) => s.articles); return <Screen title={L('مقالات', 'Articles', 'Articles')}>{a.length ? <Group>{a.map((x, i) => <Row key={x.id} icon="text-box-outline" title={P(x.title)} sub={f.greg(x.published.slice(0, 10))} last={i === a.length - 1} onPress={() => r.push({ pathname: '/article/[id]', params: { id: x.id } })} />)}</Group> : <Empty icon="newspaper-variant-outline" title={L('لا توجد مقالات منشورة', 'Aucun article publié', 'No articles published yet')} />}<AdSlot placement="articles_feed" /></Screen>; }
