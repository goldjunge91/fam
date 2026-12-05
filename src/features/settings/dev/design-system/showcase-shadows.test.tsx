import { act, render, screen } from '@testing-library/react-native';
import { i18n } from '@/i18n';
import { ShadowsShowcase } from './showcase-shadows';

it('renders dashboard, glass-card, and sheet shadow examples', async () => {
  await render(<ShadowsShowcase />);

  expect(screen.getByText('Schatten in der App')).toBeOnTheScreen();
  expect(screen.getByText('DashboardCardShell')).toBeOnTheScreen();
  expect(screen.getByText('GlassCard mit expliziter Auswahl')).toBeOnTheScreen();
  expect(screen.getByText('Normale Karte')).toBeOnTheScreen();
  expect(screen.getByText('Prominente Karte')).toBeOnTheScreen();
  expect(screen.getByText('Von unten kommendes Sheet')).toBeOnTheScreen();
});

it('localizes shadow showcase descriptions and labels', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<ShadowsShowcase />);

    expect(screen.getByText('Shadows in the app')).toBeOnTheScreen();
    expect(screen.getByText('Bottom sheet')).toBeOnTheScreen();
    expect(screen.getAllByText('No shadow')).toHaveLength(4);
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
