import { act, render, screen, userEvent } from '@testing-library/react-native';
import { i18n } from '@/i18n';
import type { PatternCategory } from './showcase-patterns';
import { PatternsShowcase } from './showcase-patterns';

it.each([
  ['screens', 'Screens und Navigation'],
  ['hybrid', 'Unistyles und StyleSheet'],
  ['accessibility', 'Accessibility und Zustände'],
] as const satisfies readonly [PatternCategory, string][])(
  'renders the %s reference page',
  async (category, title) => {
    const user = userEvent.setup();
    await render(<PatternsShowcase category={category} />);

    expect(screen.getByText(title)).toBeOnTheScreen();

    if (category === 'screens' || category === 'accessibility') {
      for (const button of screen.getAllByRole('button')) {
        await user.press(button);
      }
    }
  },
);

it('localizes screen and accessibility patterns', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<PatternsShowcase category="screens" />);

    expect(screen.getByText('Screens and navigation')).toBeOnTheScreen();
    expect(screen.getByText('Shared household')).toBeOnTheScreen();
    expect(screen.getByText('Edit product')).toBeOnTheScreen();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
