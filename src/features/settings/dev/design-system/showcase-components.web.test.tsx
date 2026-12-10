import { act, render, screen } from '@testing-library/react-native';
import { i18n } from '@/i18n';
import { ComponentsShowcase } from './showcase-components.web';

it('renders the selected component category in the web reference', async () => {
  await render(<ComponentsShowcase category="controls" />);

  expect(screen.getByText('Komponenten')).toBeOnTheScreen();
  expect(screen.getByText(/Kategorie: controls/)).toBeOnTheScreen();
});

it('localizes the web fallback showcase', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<ComponentsShowcase category="controls" />);

    expect(screen.getByText('Components')).toBeOnTheScreen();
    expect(screen.getByText('Category: controls')).toBeOnTheScreen();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
