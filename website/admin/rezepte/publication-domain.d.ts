import recipeDomain = require('./recipe-domain.js');

type RecipeDraft = Parameters<typeof recipeDomain.validateDraft>[0];

export interface PublicationContext {
  role: 'editor' | 'reviewer' | 'admin';
  draft: RecipeDraft;
  review: {
    stage: 'draft' | 'cooking' | 'translation' | 'language' | 'approved';
    cooking?: { version: number } | null;
    language?: { version: number } | null;
  };
  publication: {
    status: 'unpublished' | 'published' | 'withdrawn' | 'archived';
    publishedVersion: number | null;
    languages: string[];
  };
}

export interface DraftDifference {
  key: string;
  label: string;
  before: string;
  after: string;
}

declare const publicationDomain: {
  allowedLanguages(review: PublicationContext['review']): string[];
  canPerform(action: string, context: PublicationContext): boolean;
  compareDrafts(beforeDraft: RecipeDraft, afterDraft: RecipeDraft): DraftDifference[];
  isLiveEnglishPublished(publication: PublicationContext['publication']): boolean;
  missingWeights(draft: RecipeDraft): Array<{ key: string; label: string }>;
};

export = publicationDomain;
