import { render, screen, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { MIN_TOUCH_SIZE } from '@/constants/ui';
import { i18n } from '@/i18n';
import type { MealPlanEntry } from '../use-meal-plans';
import { weekDates } from '../week';
import { WeekGrid } from './week-grid';

function makeEntry(overrides: Partial<MealPlanEntry>): MealPlanEntry {
  return {
    id: 'entry-1',
    meal_plan_id: 'plan-1',
    household_id: 'hh-1',
    recipe_id: 'r1',
    entry_date: '2026-08-17',
    meal_slot: 'dinner',
    servings_mode: 'portions',
    portions: 4,
    people_count: null,
    recipe_title: 'Spaghetti Bolognese',
    recipe_cover_image_path: null,
    ...overrides,
  };
}

const WEEK = weekDates('2026-08-17');

describe('WeekGrid', () => {
  afterEach(async () => {
    await i18n.changeLanguage('de');
  });

  it('zeigt die drei Mahlzeiten-Slots als Spaltenkoepfe, ohne Snack', async () => {
    await render(
      <WeekGrid dates={WEEK} entries={[]} onTapEntry={jest.fn()} onTapEmptyCell={jest.fn()} />,
    );

    expect(screen.getAllByText('Frühstück').length).toBe(WEEK.length);
    expect(screen.getAllByText('Mittag').length).toBe(WEEK.length);
    expect(screen.getAllByText('Abendessen').length).toBe(WEEK.length);
    expect(screen.queryByText('Snack')).not.toBeOnTheScreen();
  });

  it('zeigt einen leeren, tippbaren Platzhalter fuer eine Zelle ohne Eintrag', async () => {
    await render(
      <WeekGrid dates={WEEK} entries={[]} onTapEntry={jest.fn()} onTapEmptyCell={jest.fn()} />,
    );

    expect(screen.getAllByText('+ Gericht').length).toBe(21); // 7 Tage x 3 Slots
  });

  it('zeigt nur so viele Tagesreihen wie `dates` lang ist', async () => {
    await render(
      <WeekGrid
        dates={['2026-08-17', '2026-08-18', '2026-08-19']}
        entries={[]}
        onTapEntry={jest.fn()}
        onTapEmptyCell={jest.fn()}
      />,
    );

    expect(screen.getAllByText('+ Gericht').length).toBe(9); // 3 Tage x 3 Slots
  });

  // fam-7ndw: der Platzhalter ist ein produktives Touch-Ziel und muss die
  // Mindestflaeche aus `MIN_TOUCH_SIZE` einhalten.
  it('haelt den Platzhalter auf mindestens 44 Punkten Touchflaeche', async () => {
    await render(
      <WeekGrid
        dates={['2026-08-17']}
        entries={[]}
        onTapEntry={jest.fn()}
        onTapEmptyCell={jest.fn()}
      />,
    );

    const addButton = screen.getAllByRole('button', { name: /Gericht hinzufügen/u })[0];

    expect(addButton).toHaveStyle({ minHeight: MIN_TOUCH_SIZE });
    expect(MIN_TOUCH_SIZE).toBeGreaterThanOrEqual(44);
  });

  it('zeigt einen zugeordneten Wochenplan-Eintrag mit Rezepttitel und Portionen', async () => {
    const entry = makeEntry({});
    await render(
      <WeekGrid dates={WEEK} entries={[entry]} onTapEntry={jest.fn()} onTapEmptyCell={jest.fn()} />,
    );

    expect(screen.getByText('Spaghetti Bolognese')).toBeOnTheScreen();
    expect(screen.getByText('4 Portionen')).toBeOnTheScreen();
  });

  it('hält lange Rezepttitel, Portionen und Aktionen bei 320 Punkten erreichbar', async () => {
    const user = userEvent.setup();
    const recipeTitle = 'Kartoffelauflauf mit Spinat und gerösteten Pinienkernen';
    const entry = makeEntry({ recipe_title: recipeTitle });
    const onTapEntry = jest.fn();
    const onTapEmptyCell = jest.fn();

    await render(
      <View style={{ width: 320 }}>
        <WeekGrid
          dates={['2026-08-17']}
          entries={[entry]}
          onTapEntry={onTapEntry}
          onTapEmptyCell={onTapEmptyCell}
        />
      </View>,
    );

    expect(screen.getByText(recipeTitle).props.numberOfLines).toBeUndefined();
    expect(screen.getByText('4 Portionen')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: `${recipeTitle}, 4 Portionen` }));
    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(onTapEntry).toHaveBeenCalledWith(entry);
    expect(onTapEmptyCell).toHaveBeenCalledWith('2026-08-17', 'breakfast');
  });

  it('ruft onTapEntry auf, wenn ein zugeordneter Eintrag angetippt wird', async () => {
    const user = userEvent.setup();
    const entry = makeEntry({});
    const onTapEntry = jest.fn();

    await render(
      <WeekGrid
        dates={WEEK}
        entries={[entry]}
        onTapEntry={onTapEntry}
        onTapEmptyCell={jest.fn()}
      />,
    );

    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese, 4 Portionen' }));

    expect(onTapEntry).toHaveBeenCalledWith(entry);
  });

  it('ruft onTapEmptyCell mit Datum und Slot auf, wenn eine leere Zelle angetippt wird (#129-Nachtrag)', async () => {
    const user = userEvent.setup();
    const onTapEmptyCell = jest.fn();

    await render(
      <WeekGrid dates={WEEK} entries={[]} onTapEntry={jest.fn()} onTapEmptyCell={onTapEmptyCell} />,
    );

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(onTapEmptyCell).toHaveBeenCalledWith('2026-08-17', 'breakfast');
  });

  it('zeigt bei einem einzelnen Tag (Tagesansicht) alle drei Mahlzeiten-Slots untereinander', async () => {
    await render(
      <WeekGrid
        dates={['2026-08-17']}
        entries={[]}
        onTapEntry={jest.fn()}
        onTapEmptyCell={jest.fn()}
      />,
    );

    expect(screen.getByText('Frühstück')).toBeOnTheScreen();
    expect(screen.getByText('Mittag')).toBeOnTheScreen();
    expect(screen.getByText('Abendessen')).toBeOnTheScreen();
    expect(screen.getAllByText('+ Gericht').length).toBe(3);
  });

  it('renders meal slots, dates, and portions in English', async () => {
    await i18n.changeLanguage('en');
    await render(
      <WeekGrid
        dates={['2026-08-17']}
        entries={[makeEntry({})]}
        onTapEntry={jest.fn()}
        onTapEmptyCell={jest.fn()}
      />,
    );

    expect(screen.getByText('Monday')).toBeOnTheScreen();
    expect(screen.getByText('Breakfast')).toBeOnTheScreen();
    expect(screen.getByText('4 servings')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Add a dish for Breakfast on Monday' }),
    ).toBeOnTheScreen();
  });
});
