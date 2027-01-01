/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import recipeDomain = require('./recipe-domain.js');
import reviewDomain = require('./review-domain.js');

function openReview() {
  document.body.innerHTML = readFileSync(join(__dirname, 'index.html'), 'utf8');
  const scope: {
    ScrappyReviewDomain: typeof reviewDomain;
    addEventListener: () => void;
    ScrappyRecipeReviews?: { render(context: unknown): void };
  } = { ScrappyReviewDomain: reviewDomain, addEventListener: jest.fn() };
  runInNewContext(readFileSync(join(__dirname, 'reviews.js'), 'utf8'), { window: scope, document });
  let key = 0;
  const draft = recipeDomain.createDraft(() => String(++key));
  draft.base.title = 'Bananen-Porridge';
  draft.base.titleEn = 'Banana porridge';
  if (!scope.ScrappyRecipeReviews) throw new Error('Review module missing');
  return { draft, render: scope.ScrappyRecipeReviews.render };
}

it('renders an assigned language review with its cooking record and bilingual text', () => {
  const { draft, render } = openReview();
  render({
    id: 'porridge',
    version: 5,
    role: 'reviewer',
    token: { generation: 1 },
    draft,
    review: {
      stage: 'language',
      canDecide: true,
      canManage: false,
      cooking: { version: 3, minutes: 12, portions: 1, note: '', photo: null },
    },
  });
  const review = document.getElementById('recipe-review-content');
  expect(review?.querySelector('.review-record .review-meta')?.textContent).toMatch(
    /12 Minuten · 1 Portion$/,
  );
  expect(review?.textContent).toContain('Sprachprüfung bestanden');
  expect(review?.querySelector('[name="reviewerEmail"]')).toBeNull();
  const languages = document.getElementById('recipe-language-content');
  expect(languages?.textContent).toContain('Bananen-Porridge');
  expect(languages?.textContent).toContain('Banana porridge');
  expect(languages?.textContent).not.toContain('Nicht erfasst Minuten');
});

it('refreshes blockers after autosave and drops stale inputs when the review stage changes', () => {
  const { draft, render } = openReview();
  const update = (version: number, stage: string, issues: string[]) =>
    render({
      draft,
      version,
      id: 'porridge',
      role: 'editor',
      token: { generation: 1, epoch: 2 },
      review: { stage, issues, canManage: true, canDecide: false },
    });
  const root = document.getElementById('recipe-review-content');
  const address = () => root?.querySelector<HTMLInputElement>('[name="reviewerEmail"]');
  update(1, 'translation', ['Titel fehlt auf Englisch.']);
  const field = address();
  if (!field) throw new Error('Assignment field missing');
  field.value = 'pruefung@example.invalid';
  field.dispatchEvent(new Event('input'));
  expect(root?.querySelector('button')?.disabled).toBe(true);
  update(2, 'translation', []);
  expect(address()?.value).toBe(field.value);
  expect(root?.querySelector('button')?.disabled).toBe(false);
  expect(root?.textContent).not.toContain('Titel fehlt');
  update(3, 'draft', []);
  expect(address()?.value).toBe('');
  expect(root?.textContent).toContain('Zur Kochprüfung senden');
  expect(root?.textContent).not.toContain('Zur Sprachprüfung senden');
});

it.each(['draft', 'translation'])('erlaubt nur Super-Admins die Selbstzuweisung in %s', (stage) => {
  const { draft, render } = openReview();
  const update = (platformAdmin: boolean, issues: string[]) =>
    render({
      id: 'porridge',
      version: 4,
      token: { generation: 1 },
      role: 'admin',
      platformAdmin,
      draft,
      review: { stage, issues, canManage: true, canDecide: false },
    });
  const self = () =>
    [...document.querySelectorAll<HTMLButtonElement>('#recipe-review-content button')].find(
      (button) => button.textContent === 'Selbst prüfen',
    );
  update(false, []);
  expect(self()).toBeUndefined();
  update(true, ['Titel fehlt']);
  expect(self()?.disabled).toBe(true);
  update(true, []);
  expect(self()?.disabled).toBe(false);
  expect(document.querySelector('[name="reviewerEmail"]')).not.toBeNull();
  update(false, []);
  expect(self()).toBeUndefined();
});
