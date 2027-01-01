/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

it('skips the hidden publication tab during keyboard navigation', () => {
  document.body.innerHTML = readFileSync(join(__dirname, 'index.html'), 'utf8');
  const publicationTab = document.getElementById('publication-tab');
  if (!publicationTab) throw new Error('Publication tab missing');
  publicationTab.hidden = true;
  runInNewContext(readFileSync(join(__dirname, 'editor-tabs.js'), 'utf8'), { document });

  const basics = document.getElementById('basics-tab');
  const language = document.getElementById('language-tab');
  if (!basics || !language) throw new Error('Editor tab missing');
  basics.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  expect(language.getAttribute('aria-selected')).toBe('true');
  expect(publicationTab.getAttribute('aria-selected')).toBe('false');

  language.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  expect(basics.getAttribute('aria-selected')).toBe('true');
});
