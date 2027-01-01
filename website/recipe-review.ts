import { z } from 'zod';
import type { Draft } from './recipe-drafts';

const version = z.int().positive().max(2147483646);
const note = z.string().trim().max(2000);
export const photoKey = z.string().regex(/^[a-f0-9-]{36}\.(jpeg|png|webp)$/);
const request = {
  expectedVersion: version,
  reviewerEmail: z.string().trim().max(320).email().optional(),
  self: z.literal(true).optional(),
};
const validAssignment = (value: { reviewerEmail?: string; self?: true }) =>
  (value.reviewerEmail !== undefined) !== (value.self === true);
const decision = { expectedVersion: version, confirmed: z.literal(true), note };
const observation = {
  minutes: z.int().positive().max(10080).nullish(),
  portions: z.int().positive().max(10000).nullish(),
  photo: photoKey.nullish(),
};
export const reviewRequest = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('requestCooking'), ...request }).refine(validAssignment),
  z.strictObject({ action: z.literal('requestLanguage'), ...request }).refine(validAssignment),
  z.strictObject({ action: z.literal('cancel'), expectedVersion: version }),
  z.strictObject({
    action: z.literal('reopenCooking'),
    expectedVersion: version,
    note: note.min(1),
  }),
  z.strictObject({
    action: z.literal('reopenLanguage'),
    expectedVersion: version,
    note: note.min(1),
  }),
  z.strictObject({
    action: z.literal('return'),
    expectedVersion: version,
    note: note.min(1),
    ...observation,
  }),
  z.strictObject({
    action: z.literal('passCooking'),
    ...decision,
    minutes: z.int().positive().max(10080),
    portions: z.int().positive().max(10000),
    photo: photoKey.nullable(),
  }),
  z.strictObject({ action: z.literal('passLanguage'), ...decision }),
]);
export type ReviewRequest = z.infer<typeof reviewRequest>;

const report = { version, note, by: z.uuid(), selfApproved: z.literal(true).optional() };
export const reviewState = z.strictObject({
  stage: z.enum(['draft', 'cooking', 'translation', 'language', 'approved']),
  contributors: z.array(z.uuid()),
  assignee: z.string().nullable(),
  cooking: z
    .strictObject({
      ...report,
      minutes: z.number(),
      portions: z.number(),
      photo: photoKey.nullable(),
    })
    .nullable(),
  language: z.strictObject(report).nullable(),
  feedback: z
    .strictObject({ ...report, kind: z.enum(['cooking', 'language']), ...observation })
    .nullable(),
  event: z.enum([
    'edit',
    'requestCooking',
    'requestLanguage',
    'passCooking',
    'passLanguage',
    'return',
    'cancel',
    'reopenCooking',
    'reopenLanguage',
  ]),
});
export type Review = z.infer<typeof reviewState>;
export function initialReview(owner: string, author: string): Review {
  return {
    stage: 'draft',
    contributors: [...new Set([owner, author])],
    assignee: null,
    cooking: null,
    language: null,
    feedback: null,
    event: 'edit',
  };
}

function byKey(a: { key: string }, b: { key: string }) {
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

// Nur die Anzeigereihenfolge der Gruppen und Zutaten ist für die Freigabe unerheblich.
function content(draft: Draft, includeEnglish: boolean) {
  const components = draft.components
    .map((group) => ({ ...group, items: [...group.items].sort(byKey) }))
    .sort(byKey);
  return JSON.stringify({ ...draft, components }, (key, value) =>
    (key === 'grams' && value === null) || (!includeEnglish && (key.endsWith('En') || key === 'en'))
      ? undefined
      : value,
  );
}

export function afterEdit(previous: Review, original: Draft, next: Draft, userId: string): Review {
  if (content(original, true) === content(next, true)) return { ...previous, event: 'edit' };
  const contributors = [...new Set([...previous.contributors, userId])];
  const baseChanged = content(original, false) !== content(next, false);
  const cooking = baseChanged ? null : previous.cooking;
  return {
    stage: cooking ? 'translation' : 'draft',
    cooking,
    language: null,
    contributors,
    assignee: null,
    feedback: previous.feedback,
    event: 'edit',
  };
}

export function reviewIssues(doc: Draft, english: boolean) {
  const issues = new Set<string>();
  const check = (de: string, en: string, what: string, required = true) => {
    if (required && !de.trim()) issues.add(what + ' fehlt auf Deutsch.');
    if (english && !!de.trim() !== !!en.trim())
      issues.add(what + ' ist nicht in beiden Sprachen vorhanden.');
  };
  check(doc.base.title, doc.base.titleEn, 'Titel');
  check(doc.base.instructions ?? '', doc.base.instructionsEn ?? '', 'Beschreibung', false);
  if (!doc.base.source.trim() || !doc.base.license.trim())
    issues.add('Ergänze die Quelle und Nutzungsrechte des Rezepts.');
  if (!doc.images.some((image) => image.stepKey === null)) issues.add('Ein Titelbild fehlt.');
  doc.images.forEach((image, index) => {
    if (!image.source.trim() || !image.license.trim())
      issues.add('Ergänze die Quelle und die Rechte für Bild ' + (index + 1) + '.');
    if (image.rightsConfirmed === false)
      issues.add('Bestätige die Nutzungsrechte für Bild ' + (index + 1) + '.');
    if (image.attributionRequired && !image.attributionText?.trim())
      issues.add('Ergänze die Namensnennung für Bild ' + (index + 1) + '.');
    check(image.alt, image.altEn, 'Beschreibung für Bild ' + (index + 1));
  });
  const used = new Map<string, number>();
  if (!doc.steps.length) issues.add('Die Zubereitung fehlt.');
  doc.steps.forEach((step, index) => {
    const label = 'Schritt ' + (index + 1);
    if (doc.images.filter((image) => image.stepKey === step.key).length > 3)
      issues.add(label + ' darf höchstens drei Bilder enthalten.');
    const texts = step.segments.filter((segment) => segment.type === 'text');
    check(texts.map((s) => s.de).join(' '), texts.map((s) => s.en).join(' '), label);
    for (const segment of step.segments) {
      if (segment.type === 'text') {
        check(segment.de, segment.en, 'Text in ' + label, false);
      } else {
        const amount = Math.round((segment.quantity ?? 0) * 100);
        used.set(segment.itemKey, (used.get(segment.itemKey) ?? 0) + amount);
      }
    }
  });
  if (!doc.components.length) issues.add('Zutaten fehlen.');
  doc.components.forEach((group, index) => {
    check(group.name, group.nameEn, 'Gruppe ' + (index + 1));
    if (!group.items.length) issues.add('In Gruppe ' + (index + 1) + ' fehlen Zutaten.');
    for (const item of group.items) {
      const label = [group.name, item.ingredientName].filter(Boolean).join(' · ') || 'Zutat';
      check(item.ingredientName, item.ingredientNameEn, label);
      check(item.note, item.noteEn, 'Hinweis für ' + label, false);
      if (!item.productId) issues.add(label + ' hat keine Produktzuordnung.');
      if (item.quantity === null) issues.add(label + ' hat keine Menge.');
      if (
        item.quantity !== null &&
        item.grams != null &&
        (item.unit === 'g' || item.unit === 'kg')
      ) {
        const weight = item.quantity * (item.unit === 'kg' ? 1000 : 1);
        if (Math.round(weight * 100) !== Math.round(item.grams * 100))
          issues.add(
            label +
              ' hat widersprüchliche Mengen. Prüfe ' +
              weight +
              ' g und ' +
              item.grams +
              ' g.',
          );
      }
      const allocated = used.get(item.key);
      if (allocated === undefined) issues.add(label + ' fehlt in der Zubereitung.');
      else if (item.quantity !== null && allocated > Math.round(item.quantity * 100))
        issues.add(label + ' überschreitet die Gesamtmenge.');
    }
  });
  return [...issues];
}

export function canDecide(
  state: Review,
  reviewerId: string | null,
  access: { role: string; userId: string; platformAdmin?: boolean },
) {
  const selfReview = access.role === 'admin' && access.platformAdmin === true;
  return (
    (state.stage === 'cooking' || state.stage === 'language') &&
    (access.role === 'reviewer' || access.role === 'admin') &&
    reviewerId === access.userId &&
    (!state.contributors.includes(access.userId) || selfReview)
  );
}

export function displayReview(
  state: Review,
  reviewerId: string | null,
  access: { role: string; userId: string; platformAdmin?: boolean },
  doc: Draft,
) {
  const { stage, assignee, cooking, language, feedback } = state;
  return {
    stage,
    assignee,
    canManage: access.role !== 'reviewer',
    canDecide: canDecide(state, reviewerId, access),
    cooking: cooking && {
      version: cooking.version,
      minutes: cooking.minutes,
      portions: cooking.portions,
      note: cooking.note,
      photo: cooking.photo,
    },
    language: language && { version: language.version, note: language.note },
    feedback: feedback && {
      kind: feedback.kind,
      version: feedback.version,
      note: feedback.note,
      minutes: feedback.minutes,
      portions: feedback.portions,
      photo: feedback.photo,
    },
    issues: stage === 'approved' ? [] : reviewIssues(doc, !!cooking),
  };
}

type Transition =
  | { state: Review; reviewer: string | null }
  | { message: string; issues?: string[]; forbidden?: boolean };
export async function transition(
  state: Review,
  reviewerId: string | null,
  doc: Draft,
  input: ReviewRequest,
  access: {
    role: string;
    userId: string;
    email?: string | null;
    platformAdmin?: boolean;
    findReviewer: (email: string) => Promise<string | null>;
  },
): Promise<Transition> {
  const { stage } = state;
  const event = input.action;
  const wrongStage = { message: 'Diese Aktion passt nicht zum aktuellen Prüfstand.' };
  const forbidden = {
    message: 'Nur die zugewiesene Prüferin oder der zugewiesene Prüfer darf diese Fassung prüfen.',
    forbidden: true,
  };
  if (input.action === 'requestCooking' || input.action === 'requestLanguage') {
    if (access.role === 'reviewer') return forbidden;
    const cooking = input.action === 'requestCooking';
    if (cooking ? stage !== 'draft' : stage !== 'translation' || !state.cooking) return wrongStage;
    const issues = reviewIssues(doc, !cooking);
    if (issues.length) return { message: 'Ergänze zuerst die fehlenden Angaben.', issues };
    const self = input.self === true;
    if (self && (access.role !== 'admin' || access.platformAdmin !== true))
      return {
        message: 'Nur ein aktuell bestätigter Plattform-Admin darf die eigene Fassung prüfen.',
        forbidden: true,
      };
    const email = self ? access.email?.toLowerCase() : input.reviewerEmail?.toLowerCase();
    if (!email) return { message: 'Die Sitzung enthält keine gültige E-Mail-Adresse.' };
    const reviewer = self ? access.userId : await access.findReviewer(email);
    if (!reviewer) return { message: 'Für diese Adresse ist keine Prüfrolle verfügbar.' };
    if (!self && (state.contributors.includes(reviewer) || reviewer === access.userId))
      return { message: 'Wähle eine unabhängige Person ohne Beteiligung an der Bearbeitung.' };
    return {
      state: {
        ...state,
        stage: cooking ? 'cooking' : 'language',
        assignee: email,
        event,
        feedback: null,
      },
      reviewer,
    };
  }
  if (input.action === 'reopenCooking' || input.action === 'reopenLanguage') {
    if (access.role !== 'admin')
      return { message: 'Nur die Administration kann Prüfungen erneut öffnen.', forbidden: true };
    const cooking = input.action === 'reopenCooking';
    if (stage !== 'approved' && !(stage === 'translation' && cooking)) return wrongStage;
    return {
      state: {
        ...state,
        event,
        stage: cooking ? 'draft' : 'translation',
        assignee: null,
        cooking: cooking ? null : state.cooking,
        language: null,
        feedback: {
          version: input.expectedVersion,
          kind: cooking ? 'cooking' : 'language',
          note: input.note,
          by: access.userId,
        },
      },
      reviewer: null,
    };
  }
  if (stage !== 'cooking' && stage !== 'language') return wrongStage;
  const pending: Review = {
    ...state,
    assignee: null,
    event,
    stage: stage === 'language' ? 'translation' : 'draft',
  };
  if (input.action === 'cancel') {
    if (access.role === 'reviewer') return forbidden;
    return { state: pending, reviewer: null };
  }
  if (!canDecide(state, reviewerId, access)) return forbidden;
  const record = {
    version: input.expectedVersion,
    by: access.userId,
    note: input.note,
    ...(input.action !== 'return' &&
    access.role === 'admin' &&
    access.platformAdmin === true &&
    state.contributors.includes(access.userId)
      ? { selfApproved: true as const }
      : {}),
  };
  if (input.action === 'return') {
    const { minutes, portions, photo } = input;
    if (stage === 'language' && (minutes || portions || photo)) return wrongStage;
    return {
      state: { ...pending, feedback: { ...record, kind: stage, minutes, portions, photo } },
      reviewer: null,
    };
  }
  if ((stage === 'cooking') !== (input.action === 'passCooking')) return wrongStage;
  const issues = reviewIssues(doc, stage === 'language');
  if (issues.length) return { message: 'Diese Fassung ist unvollständig.', issues };
  if (input.action === 'passCooking') {
    const cooking = {
      ...record,
      minutes: input.minutes,
      portions: input.portions,
      photo: input.photo,
    };
    return { state: { ...pending, stage: 'translation', cooking }, reviewer: null };
  }
  if (!state.cooking) return wrongStage;
  return { state: { ...pending, stage: 'approved', language: record }, reviewer: null };
}
