import { useLocalSearchParams } from 'expo-router';
import { useI18n } from '../../lib/i18n';
import { useRemote } from '../../lib/remote';
import { useFmt } from '../../ui/hooks';
import { Empty, Screen, T } from '../../ui/kit';
export default function Article() { const { id } = useLocalSearchParams<{ id: string }>(); const { L, P } = useI18n(); const f = useFmt(); const a = useRemote((s) => s.articles).find((x) => x.id === id); return <Screen title={L('مقال', 'Article', 'Article')} gap={14}>{a ? <><T v="title">{P(a.title)}</T><T v="small" c="soft">{f.greg(a.published.slice(0, 10))}</T>{P(a.body).split(/\n{2,}/).map((x, i) => <T key={i} selectable style={{ lineHeight: 28 }}>{x}</T>)}{a.source ? <T v="smallM" c="goldInk">{L('المصدر', 'Source', 'Source')}: {a.source}</T> : null}</> : <Empty icon="file-question-outline" title={L('لم نجد هذا المقال', 'Article introuvable', 'Article not found')} />}</Screen>; }
