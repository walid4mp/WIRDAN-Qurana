import { z } from 'zod';
const text = (max: number) => z.string().trim().min(1).max(max);
export const tri = (max: number) => z.tuple([text(max), text(max), text(max)]);
const https = z.url({ protocol: /^https$/ }).max(500);
export const password = z.string().min(10).max(200);
export const email = z.email().max(200).transform((s) => s.toLowerCase());
export const personName = z.string().trim().min(2).max(40).regex(/^[^<>\p{Cc}\p{Cf}]+$/u);
const question = z.object({ cat: text(40), level: z.union([z.literal(1), z.literal(2), z.literal(3)]), type: z.enum(['mc', 'tf']), q: tri(400), options: z.array(tri(200)).length(4).optional(), answer: z.boolean().optional(), exp: tri(800), src: tri(300) }).strict()
  .refine((q) => (q.type === 'mc' ? !!q.options && q.answer === undefined : q.answer !== undefined && !q.options), 'mc needs 4 options (the first is correct); tf needs an answer')
  .refine((q) => !q.options || [0, 1, 2].every((l) => new Set(q.options!.map((o) => o[l])).size === 4), 'options must differ');
const riwaya = z.enum(['hafs', 'warsh']);
export const countries = z.array(z.string().regex(/^[A-Z]{2}$/)).max(60).refine((c) => new Set(c).size === c.length, 'countries must differ');
export const approval = z.object({ sha: z.string().regex(/^[0-9a-f]{64}$/), reviewer: text(120), credential: text(200), note: text(1000), password: z.string().max(200) }).strict();
/** One schema per kind of managed content; the first tuple item is Arabic, then French, then English. */
export const KINDS = {
  question, category: z.object({ icon: text(60).regex(/^[a-z0-9-]+$/), title: tri(60) }).strict(),
  challenge: z.object({ icon: text(60).regex(/^[a-z0-9-]+$/), days: z.int().min(1).max(365), title: tri(80), desc: tri(200), weekly: z.int().min(0).max(6).optional(), ramadan: z.boolean().optional() }).strict(),
  article: z.object({ title: tri(160), body: tri(20000), source: text(300) }).strict(), announcement: z.object({ title: tri(120), body: tri(600) }).strict(),
  card: z.object({ title: tri(80), image: z.string().max(500).regex(/^(https:\/\/\S+|\/media\/[0-9a-f-]{36})$/), category: z.enum(['ayah', 'wall', 'dua', 'friday', 'ramadan', 'eid']) }).strict(),
  /** `riwaya` is what is recited; `numbering` is the verse count a Warsh recording's files follow; `verified` is needed to publish. */
  reciter: z.object({ ar: text(80), en: text(80), base: https.optional(), riwaya, numbering: riwaya.optional(), verified: z.object({ by: text(120), note: text(500) }).strict().optional() }).strict().refine((r) => (r.riwaya === 'warsh') === !!r.numbering, 'numbering is required for Warsh and only for Warsh'), translation: z.object({ ar: z.string().max(400).optional(), fr: z.string().max(400).optional(), en: z.string().max(400).optional() }).strict(),
} as const;
export type Kind = keyof typeof KINDS;
export const itemId = z.string().trim().min(1).max(400);
const placement = z.enum(['more_bottom', 'weather_bottom', 'gallery_feed', 'quiz_result', 'articles_feed']);
const unit = z.string().regex(/^ca-app-pub-\d{16}\/\d{10}$/);
const formats = ['android', 'ios'].flatMap((p) => ['banner', 'native', 'interstitial', 'rewarded'].map((f) => `${p}_${f}`)) as [string, ...string[]];
export const ads = z.object({ enabled: z.boolean(), testMode: z.boolean(), placements: z.partialRecord(placement, z.boolean()), units: z.partialRecord(z.enum(formats), unit), minIntervalSec: z.int().min(60).max(86400) }).strict();
export const result = z.object({ id: text(60), mode: z.enum(['daily', 'weekly', 'practice', 'timed', 'exam']), day: z.string().regex(/^\d{4}-\d\d-\d\d$/), answers: z.array(z.object({ id: text(80), choice: z.int().min(-1).max(3) })).min(1).max(30) });
