import { render, screen, userEvent } from '@testing-library/react-native';

import { borderWidth, font } from '@/components/theme';
import { i18n } from '@/i18n';
import { StoreSummaryCard } from './store-summary-card';

let mockFontScale = 1;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 320, height: 780, scale: 1, fontScale: mockFontScale }),
}));

jest.mock('@/lib/platform/haptics', () => ({
  heavy: jest.fn(),
  light: jest.fn(),
  medium: jest.fn(),
  selection: jest.fn(),
  success: jest.fn(),
}));

describe('StoreSummaryCard', () => {
  beforeEach(async () => {
    mockFontScale = 1;
    await i18n.changeLanguage('de');
  });

  it.each([
    [1, '0 of 1 item,'],
    [2, '0 of 2 items,'],
  ] as const)('announces the English total for %i items', async (totalCount, expected) => {
    await i18n.changeLanguage('en');
    await render(
      <StoreSummaryCard
        name="No store"
        color="#B5623F"
        totalCount={totalCount}
        checkedCount={0}
        totalEstimate={0}
        openCategoryColors={[]}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: new RegExp(expected) })).toBeOnTheScreen();
  });

  it('zeigt die Marktfarbe als kräftigen Kartenakzent', async () => {
    const onPress = jest.fn();
    await render(
      <StoreSummaryCard
        name="REWE"
        color="#B5623F"
        totalCount={3}
        checkedCount={1}
        totalEstimate={8.4}
        openCategoryColors={['#748C5B']}
        onPress={onPress}
      />,
    );

    const card = screen.getByRole('button', { name: /REWE/ });
    expect(card).toHaveStyle({
      backgroundColor: '#B5623F16',
      borderColor: '#B5623F66',
      borderWidth: borderWidth.base,
      minHeight: 92,
    });

    await userEvent.setup().press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not cap the unassigned store label to one line', async () => {
    await render(
      <StoreSummaryCard
        name="Ohne Markt"
        color="#748C5B"
        totalCount={0}
        checkedCount={0}
        totalEstimate={0}
        openCategoryColors={[]}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText('Ohne Markt').props.numberOfLines).not.toBe(1);
  });

  it('stacks market content when the system font needs more width', async () => {
    mockFontScale = font.reflowAtScale;
    await render(
      <StoreSummaryCard
        name="Ohne Markt"
        color="#748C5B"
        totalCount={0}
        checkedCount={0}
        totalEstimate={0}
        openCategoryColors={[]}
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Ohne Markt/ })).toHaveStyle({
      flexDirection: 'column',
      alignItems: 'stretch',
    });
  });
});
