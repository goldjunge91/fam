import { z } from 'zod';
import type { Draft } from './recipe-drafts';
import { type Review, reviewIssues } from './recipe-review';

const version = z.int().positive().max(2147483646);
const languages = z.union([
  z.tuple([z.literal('de')]),
  z.tuple([z.literal('de'), z.literal('en')]),
]);
export const publicationState = z.strictObject({
  status: z.enum(['unpublished', 'published', 'withdrawn', 'archived']),
  publishedVersion: version.nullable(),
  languages: z.union([z.tuple([]), languages]),
});
export type Publication = z.infer<typeof publicationState>;
export const unpublished: Publication = {
  status: 'unpublished',
  publishedVersion: null,
  languages: [],
};
export const publicationRequest = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('publish'), expectedVersion: version, languages }),
  z.strictObject({
    action: z.literal('restore'),
    expectedVersion: version,
    sourceVersion: version,
  }),
  z.strictObject({
    action: z.enum(['archive', 'unarchive', 'withdraw', 'withdrawEnglish']),
    expectedVersion: version,
  }),
]);
type Input = z.infer<typeof publicationRequest>;

export function currentUserSelfApproved(review: Review, english: boolean, userId: string) {
  return (
    (review.cooking?.selfApproved === true && review.cooking.by === userId) ||
    (english && review.language?.selfApproved === true && review.language.by === userId)
  );
}

export function publicationChange(
  { publication, review, document }: { publication: Publication; review: Review; document: Draft },
  input: Input,
  access: { userId: string; platformAdmin: boolean } = { userId: '', platformAdmin: false },
): { message: string } | { state: Publication } {
  const { status } = publication;
  if (status === 'archived') {
    return input.action === 'unarchive'
      ? { state: unpublished }
      : { message: 'Hole das Rezept zuerst aus dem Archiv.' };
  }
  if (input.action === 'withdraw' && status === 'published') {
    return { state: { ...unpublished, status: 'withdrawn' } };
  }
  if (
    input.action === 'withdrawEnglish' &&
    status === 'published' &&
    publication.languages.length === 2
  ) {
    return { state: { ...publication, languages: ['de'] } };
  }
  if (review.stage === 'cooking' || review.stage === 'language') {
    return { message: 'Schließe zuerst die offene Prüfung ab oder nimm sie zurück.' };
  }
  if (input.action === 'archive') return { state: { ...unpublished, status: 'archived' } };
  if (input.action === 'restore' && input.sourceVersion < input.expectedVersion)
    return { state: publication };
  if (input.action !== 'publish')
    return { message: 'Diese Aktion passt nicht zum aktuellen Stand.' };
  const english = input.languages.length === 2;
  if (!review.cooking || !['translation', 'approved'].includes(review.stage))
    return { message: 'Die Kochprüfung fehlt.' };
  if (english && (!review.language || review.stage !== 'approved'))
    return { message: 'Die englische Fassung braucht eine Sprachfreigabe.' };
  if (currentUserSelfApproved(review, english, access.userId) && !access.platformAdmin)
    return { message: 'Die eigene Freigabe erfordert eine aktuelle Plattformrolle.' };
  const [issue] = reviewIssues(document, english);
  if (issue) return { message: issue };
  for (const group of document.components) {
    if (group.name.trim().length > 120)
      return { message: 'Ein Gruppenname überschreitet 120 Zeichen.' };
    for (const item of group.items) {
      const weight = grams(item);
      if (!weight || weight > 999999.99)
        return { message: `Prüfe das Gesamtgewicht in Gramm für ${item.ingredientName}.` };
    }
  }
  return {
    state: {
      status: 'published',
      publishedVersion: input.expectedVersion,
      languages: input.languages,
    },
  };
}

type Ingredient = Draft['components'][number]['items'][number];
function grams(item: Ingredient) {
  if (item.unit === 'g') return item.quantity;
  if (item.unit === 'kg') return Math.round((item.quantity ?? 0) * 1000);
  return item.grams ?? null;
}

// Nur explizit ausgewählte Felder dürfen die private Redaktion verlassen.
export function catalogContent(doc: Draft, language: 'de' | 'en') {
  const en = language === 'en';
  const base = doc.base;
  const components = doc.components.map((group, position) => ({
    key: group.key,
    position,
    name: (en ? group.nameEn : group.name).trim(),
    servingGrams: group.servingGrams,
    items: group.items.map((item, position) => ({
      key: item.key,
      position,
      ingredientName: en ? item.ingredientNameEn : item.ingredientName,
      note: en ? item.noteEn : item.note,
      productId: item.productId,
      quantity: item.quantity,
      unit: item.unit,
      grams: grams(item),
      optional: item.optional,
    })),
  }));
  const items = new Map(
    components.flatMap((group) => group.items.map((item) => [item.key, item] as const)),
  );
  const steps = doc.steps.map((step, position) => {
    const segments = step.segments.map((part) =>
      part.type === 'text' ? { type: part.type, text: part[language] } : part,
    );
    const text = segments
      .map((part) => {
        if (part.type === 'text') return part.text;
        if (part.referenceOnly && part.quantity === null) return '';
        const item = items.get(part.itemKey);
        if (!item) throw new Error('missing_ingredient');
        if (part.quantity === null) return item.ingredientName;
        const one = part.quantity === 1;
        const units = en
          ? {
              piece: one ? 'piece' : 'pieces',
              portion: one ? 'portion' : 'portions',
              package: one ? 'pack' : 'packs',
            }
          : {
              piece: 'Stück',
              portion: one ? 'Portion' : 'Portionen',
              package: one ? 'Packung' : 'Packungen',
            };
        const unit =
          item.unit === 'piece' || item.unit === 'portion' || item.unit === 'package'
            ? units[item.unit]
            : item.unit;
        const quantity = part.quantity.toLocaleString(en ? 'en' : 'de');
        return `${quantity} ${unit} ${item.ingredientName}`;
      })
      .filter(Boolean)
      .join('\n')
      .trim();
    return { key: step.key, position, timerMinutes: step.timerMinutes, text, segments };
  });
  return {
    title: (en ? base.titleEn : base.title).trim(),
    instructions: (en ? base.instructionsEn : base.instructions)?.trim() || null,
    defaultServings: base.defaultServings,
    prepTimeMinutes: base.prepTimeMinutes,
    cookTimeMinutes: base.cookTimeMinutes,
    source: base.source,
    license: base.license,
    components,
    steps,
    images: doc.images.map((image, position) => ({
      key: image.key,
      position,
      stepKey: image.stepKey,
      source: image.source,
      license: image.license,
      sourceUrl: image.sourceUrl,
      sourcePageUrl: image.sourcePageUrl,
      author: image.author,
      licenseUrl: image.licenseUrl,
      attributionRequired: image.attributionRequired,
      attributionText: image.attributionText,
      alt: en ? image.altEn : image.alt,
    })),
  };
}
