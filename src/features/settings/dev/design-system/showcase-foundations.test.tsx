import { act, render, screen } from '@testing-library/react-native';
import { i18n } from '@/i18n';
import type { FoundationCategory } from './showcase-foundations';
import { FoundationsShowcase } from './showcase-foundations';

it.each([
  ['theme', 'Theme-Laufzeit'],
  ['colors', 'Farben und Töne'],
  ['typography', 'Typografie'],
  ['tokens', 'Abstände, Formen und Effekte'],
] as const satisfies readonly [FoundationCategory, string][])(
  'renders the %s reference page',
  async (category, title) => {
    await render(<FoundationsShowcase category={category} />);

    expect(screen.getByText(title)).toBeOnTheScreen();
  },
);

it('localizes the foundations reference page', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<FoundationsShowcase category="theme" />);

    expect(screen.getByText('Theme runtime')).toBeOnTheScreen();
    expect(screen.getByText('Active state')).toBeOnTheScreen();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
