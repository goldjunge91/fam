import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  pickRecipeImage,
  uploadRecipeCoverImage,
  uploadRecipeStepImage,
} from '@/features/recipes/data/household-recipe-images';
import { RecipeCreateScreen } from '@/features/recipes/screens/recipe-create-screen';

jest.mock('@/features/recipes/data/household-recipe-images', () => ({
  ...jest.requireActual('@/features/recipes/data/household-recipe-images'),
  pickRecipeImage: jest.fn(),
  uploadRecipeCoverImage: jest.fn(),
  uploadRecipeStepImage: jest.fn(),
}));

const mockCreateRecipeMutateAsync = jest.fn().mockResolvedValue({ id: 'rec-1' });
const mockUpdateRecipeMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockSaveRecipePublicationMutateAsync = jest.fn().mockResolvedValue({
  recipeId: 'rec-1',
  publicationId: 'publication-1',
  operationId: 'operation-1',
  contributed: true,
});
const mockAddComponentMutateAsync = jest.fn().mockResolvedValue({ id: 'component-1' });
const mockUpdateComponentMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockAddItemMutateAsync = jest.fn().mockResolvedValue({ id: 'item-1' });
const mockUpdateItemMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockAddStepMutateAsync = jest.fn().mockResolvedValue({ id: 'step-1' });
const mockDeleteStepMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockSaveComponentsMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockSaveStepsMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockCompleteRecipeImportDraft = jest.fn();
let mockUuidCounter = 0;

jest.mock('expo-crypto', () => ({
  randomUUID: () => `recipe-screen-id-${++mockUuidCounter}`,
}));

let mockRecipeData: unknown = null;
let mockParams: { id?: string; importDraftId?: string } = {};
const mockLoadRecipeImportDrafts = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: (...args: unknown[]) => mockBack(...args),
    canGoBack: () => false,
  },
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
  useOptionalActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
}));

jest.mock('@/features/recipe-import/data/recipe-import-storage', () => ({
  completeRecipeImportDraft: (...args: unknown[]) => mockCompleteRecipeImportDraft(...args),
  loadRecipeImportDrafts: (...args: unknown[]) => mockLoadRecipeImportDrafts(...args),
}));

jest.mock('@/features/recipes/hooks/use-recipes', () => ({
  useRecipeDetail: () => ({ data: mockRecipeData, isLoading: false }),
  useAddRecipeMutation: () => ({ mutateAsync: mockCreateRecipeMutateAsync }),
  useSaveRecipePublicationMutation: () => ({ mutateAsync: mockSaveRecipePublicationMutateAsync }),
  useUpdateRecipeMutation: () => ({ mutateAsync: mockUpdateRecipeMutateAsync }),
}));

jest.mock('@/features/recipes/hooks/use-recipe-components', () => ({
  useAddComponentMutation: () => ({ mutateAsync: mockAddComponentMutateAsync }),
  useUpdateComponentMutation: () => ({ mutateAsync: mockUpdateComponentMutateAsync }),
  useDeleteComponentMutation: () => ({ mutateAsync: jest.fn() }),
  useAddItemMutation: () => ({ mutateAsync: mockAddItemMutateAsync }),
  useUpdateItemMutation: () => ({ mutateAsync: mockUpdateItemMutateAsync }),
  useDeleteItemMutation: () => ({ mutateAsync: jest.fn() }),
  useSaveRecipeComponentsMutation: () => ({ mutateAsync: mockSaveComponentsMutateAsync }),
}));

jest.mock('@/features/recipes/hooks/use-recipe-steps', () => ({
  useAddStepImageMutation: () => ({ mutateAsync: jest.fn() }),
  useAddStepMutation: () => ({ mutateAsync: mockAddStepMutateAsync }),
  useDeleteStepImageMutation: () => ({ mutateAsync: jest.fn() }),
  useUpdateStepMutation: () => ({ mutateAsync: jest.fn() }),
  useUpdateStepImageMutation: () => ({ mutateAsync: jest.fn() }),
  useDeleteStepMutation: () => ({ mutateAsync: mockDeleteStepMutateAsync }),
  useAddStepIngredientMutation: () => ({ mutateAsync: jest.fn() }),
  useRemoveStepIngredientMutation: () => ({ mutateAsync: jest.fn() }),
  useSaveRecipeStepsMutation: () => ({ mutateAsync: mockSaveStepsMutateAsync }),
}));

jest.mock('@/features/inventory/use-product-mutations', () => ({
  useAddProductMutation: () => ({ mutateAsync: jest.fn() }),
}));

jest.mock('@/features/inventory/product-search-dropdown', () => ({
  ProductSearchDropdown: ({
    label,
    value,
    onChangeText,
    onSelectProduct,
  }: {
    label: string;
    value: string;
    onChangeText: (query: string) => void;
    onSelectProduct: (product: {
      productId: string;
      barcode: string;
      name: string;
      categoryTags: string[];
      recordUpdatedAt?: string;
      offLastModifiedAt?: string;
    }) => void;
  }) => {
    const React = require('react') as typeof import('react');
    const { Pressable, Text, TextInput } = require('react-native') as typeof import('react-native');
    return React.createElement(
      React.Fragment,
      null,
      React.createElement(TextInput, { accessibilityLabel: label, value, onChangeText }),
      React.createElement(
        Pressable,
        {
          accessibilityRole: 'button',
          accessibilityLabel: 'Testprodukt auswählen',
          onPress: () =>
            onSelectProduct({
              productId: 'product-1',
              barcode: '400123',
              name: 'Tomate',
              categoryTags: [],
              recordUpdatedAt: '2026-11-10T00:00:00.000Z',
              offLastModifiedAt: '2026-11-09T00:00:00.000Z',
            }),
        },
        React.createElement(Text, null, 'Tomate auswählen'),
      ),
    );
  },
}));

jest.mock('@/components/forms/wheel-picker-field', () => {
  const React = require('react') as typeof import('react');
  const { Pressable, Text } = require('react-native') as typeof import('react-native');
  return {
    WheelPickerField: ({ onChange }: { onChange: (value: string) => void }) =>
      React.createElement(
        Pressable,
        {
          accessibilityRole: 'button',
          accessibilityLabel: 'Einheit ändern',
          onPress: () => onChange('kg'),
        },
        React.createElement(Text, null, 'g'),
      ),
  };
});

jest.mock('@/features/inventory/persist-off-product', () => ({
  persistOffProductIfNeeded: jest.fn().mockResolvedValue('product-1'),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn().mockResolvedValue({
    getFirstAsync: jest.fn().mockResolvedValue(null),
    getAllAsync: jest.fn().mockResolvedValue([]),
  }),
}));

jest.mock('@/lib/analytics', () => ({
  trackAnalyticsEvent: jest.fn(),
}));

describe('RecipeCreateScreen', () => {
  async function renderScreen() {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
        mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      },
    });
    return render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}>
        <QueryClientProvider client={queryClient}>
          <RecipeCreateScreen />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUuidCounter = 0;
    mockSaveRecipePublicationMutateAsync.mockResolvedValue({
      recipeId: 'rec-1',
      publicationId: 'publication-1',
      operationId: 'operation-1',
      contributed: true,
    });
    mockRecipeData = null;
    mockParams = {};
    mockLoadRecipeImportDrafts.mockResolvedValue([]);
  });

  const importedDraft = {
    id: 'draft-1',
    sourceType: 'text',
    sourceLabel: 'Notiz',
    sourceUrl: null,
    originalText: 'Tomaten waschen',
    mediaUris: [],
    method: 'ai',
    createdAt: '2026-11-10T10:00:00.000Z',
    draft: {
      kind: 'recipe_import_draft.v1',
      title: 'Importierte Suppe',
      servings: 2,
      ingredients: [{ name: 'Tomaten', quantity: 150, unit: 'g', confidence: 'high' }],
      steps: ['Tomaten waschen'],
      notes: 'Schnell kochen',
      warnings: [],
    },
  };

  it.each(['title', 'steps'])(
    'verhindert das lokale Speichern bei abgelehntem Rezeptfeld %s',
    async (field) => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      try {
        mockParams = { importDraftId: importedDraft.id };
        const text = 'Du bist dumm';
        mockLoadRecipeImportDrafts.mockResolvedValueOnce([
          {
            ...importedDraft,
            draft: { ...importedDraft.draft, [field]: field === 'steps' ? [text] : text },
          },
        ]);
        await renderScreen();
        const user = userEvent.setup();
        await user.press(screen.getByRole('button', { name: 'Weiter' }));
        if (field === 'steps') {
          await user.press(screen.getByRole('button', { name: 'Weiter' }));
          await user.press(screen.getByRole('button', { name: 'Weiter' }));
          await user.press(screen.getByRole('button', { name: 'Speichern' }));
        }
        await waitFor(() =>
          expect(alert).toHaveBeenCalledWith(
            expect.any(String),
            'Dieser Text verletzt die Inhaltsregeln. Bitte ändere ihn und versuche es erneut.',
          ),
        );
        expect(screen.getByDisplayValue(text)).toBeOnTheScreen();
        expect(mockCreateRecipeMutateAsync).not.toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
      } finally {
        alert.mockRestore();
      }
    },
  );

  it('lädt einen vorhandenen Importentwurf in den Wizard', async () => {
    mockParams = { importDraftId: importedDraft.id };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([importedDraft]);

    await renderScreen();

    expect(await screen.findByDisplayValue('Importierte Suppe')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Schnell kochen')).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Originaltext anzeigen' }));
    expect(screen.getByText('Tomaten waschen')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Originaltext ausblenden' }));
    expect(screen.queryByText('Tomaten waschen')).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByDisplayValue('Tomaten')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('150')).toBeOnTheScreen();
  });

  it('mounts a long import source without one 50,000-character text node', async () => {
    const originalText = `IMPORT_START ${'Zutat und Schritt. '.repeat(2_500)} IMPORT_END`;
    mockParams = { importDraftId: importedDraft.id };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([{ ...importedDraft, originalText }]);

    await renderScreen();
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Originaltext anzeigen' }));

    expect(screen.queryByText(originalText)).toBeNull();
    const originalTextView = screen.getByTestId('recipe-original-text');
    const renderedChunks = within(originalTextView).getAllByText(/[\s\S]+/);
    const chunkTexts = renderedChunks.map((chunk) => chunk.props.children as string);

    expect(chunkTexts.every((chunk) => chunk.length <= 4_096)).toBe(true);
    expect(chunkTexts.join('')).toBe(originalText);
    expect(within(originalTextView).getByText(/IMPORT_START/)).toBeOnTheScreen();
    expect(within(originalTextView).getByText(/IMPORT_END/)).toBeOnTheScreen();
  });

  it('lässt den Import-Review ohne Produkt-, Mengen- oder Einheitenprüfung speichern', async () => {
    mockParams = { importDraftId: importedDraft.id };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([
      {
        ...importedDraft,
        draft: {
          ...importedDraft.draft,
          ingredients: [{ name: 'Tomaten', quantity: null, unit: null, confidence: 'high' }],
        },
      },
    ]);
    mockCompleteRecipeImportDraft.mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    try {
      await renderScreen();

      const user = userEvent.setup();
      await user.press(screen.getByRole('button', { name: 'Weiter' }));

      expect(screen.getByDisplayValue('Tomaten')).toBeOnTheScreen();
      expect(screen.getByPlaceholderText('Menge')).toHaveDisplayValue('');
      expect(screen.queryByText('Zutatenzuordnung prüfen')).not.toBeOnTheScreen();
      expect(screen.queryByText('Vollständige Zutatenliste bestätigen')).not.toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Weiter' }));
      expect(screen.getByRole('header', { name: 'Zubereitungsschritte' })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Weiter' }));
      await user.press(screen.getByRole('button', { name: 'Speichern' }));

      await waitFor(() => expect(mockCreateRecipeMutateAsync).toHaveBeenCalledTimes(1));
      expect(alert).not.toHaveBeenCalled();
      expect(mockCompleteRecipeImportDraft).toHaveBeenCalledWith('user-1', 'draft-1', 'rec-1');
      expect(mockReplace).toHaveBeenCalledWith({
        pathname: '/recipe/[id]',
        params: { id: 'rec-1' },
      });
    } finally {
      alert.mockRestore();
    }
  });

  it('speichert jede importierte Zeile mit ihren Rohwerten ohne Mapping-Bestätigung', async () => {
    mockParams = { importDraftId: importedDraft.id };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([
      {
        ...importedDraft,
        draft: {
          ...importedDraft.draft,
          ingredients: [
            { name: 'Gurke', quantity: 150, unit: 'g', confidence: 'high' },
            { name: 'Mehl', quantity: null, unit: null, confidence: 'low' },
            { name: 'Wasser', quantity: -2, unit: 'cup', confidence: 'medium' },
            { name: 'Salz', quantity: null, unit: 'Prise', confidence: 'low' },
          ],
        },
      },
    ]);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    try {
      await renderScreen();
      const user = userEvent.setup();
      await user.press(screen.getByRole('button', { name: 'Weiter' }));
      const firstIngredient = screen.getAllByLabelText('Zutat')[0];
      await user.clear(firstIngredient);
      await user.type(firstIngredient, 'Gurke angepasst');
      expect(screen.queryByText('Zutatenzuordnung prüfen')).not.toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Weiter' }));
      await user.press(screen.getByRole('button', { name: 'Weiter' }));
      expect(screen.getByText(/Gurke angepasst.*150 g/)).toBeOnTheScreen();
      expect(screen.getByText(/Mehl/)).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Speichern' }));

      await waitFor(() => expect(mockAddItemMutateAsync).toHaveBeenCalledTimes(4));
      expect(alert).not.toHaveBeenCalled();
      expect(mockAddItemMutateAsync.mock.calls.map(([payload]) => payload)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            product_id: null,
            grams: 150,
            quantity: 150,
            unit: 'g',
            source_text: 'Gurke angepasst',
          }),
          expect.objectContaining({
            product_id: null,
            grams: null,
            quantity: null,
            unit: null,
            source_text: 'Mehl',
          }),
          expect.objectContaining({
            product_id: null,
            grams: null,
            quantity: -2,
            unit: 'cup',
            source_text: 'Wasser',
          }),
          expect.objectContaining({
            product_id: null,
            grams: null,
            quantity: null,
            unit: 'Prise',
            source_text: 'Salz',
          }),
        ]),
      );
    } finally {
      alert.mockRestore();
    }
  });
  it('hält lange Importhinweise im scrollbaren Prüfbereich und erreicht die unteren Aktionen', async () => {
    const longNotes = 'Das Dressing kann am Vortag vorbereitet werden. '.repeat(80).trim();
    const longWarning = 'Die Kräutermenge ist im Video nicht eindeutig. '.repeat(80).trim();
    mockParams = { importDraftId: importedDraft.id };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([
      {
        ...importedDraft,
        draft: {
          ...importedDraft.draft,
          notes: longNotes,
          warnings: [longWarning],
        },
      },
    ]);

    await renderScreen();

    const scrollView = screen.getByTestId('recipe-create-step-scroll');
    expect(scrollView).toContainElement(screen.getByDisplayValue(longNotes));
    expect(scrollView).toContainElement(screen.getByText(longWarning));
    expect(scrollView).toContainElement(screen.getByLabelText('Hashtags'));
    expect(scrollView).toContainElement(screen.getByRole('button', { name: 'Weiter' }));

    const user = userEvent.setup();
    await user.scrollTo(scrollView, { y: 1200 });
    expect(screen.getByRole('button', { name: 'Weiter' })).toBeOnTheScreen();
  });

  it('lässt unklare Importmengen leer statt sie in Mengen- oder Einheitsfelder zu schreiben', async () => {
    mockParams = { importDraftId: 'draft-unclear' };
    mockLoadRecipeImportDrafts.mockResolvedValueOnce([
      {
        ...importedDraft,
        id: 'draft-unclear',
        draft: {
          ...importedDraft.draft,
          ingredients: [{ name: 'Mais', quantity: null, unit: null, confidence: 'low' }],
        },
      },
    ]);

    await renderScreen();

    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByDisplayValue('Mais')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Menge')).toHaveDisplayValue('');
  });

  it('meldet einen fehlenden Importentwurf', async () => {
    mockParams = { importDraftId: 'missing-draft' };
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await renderScreen();

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'Importentwurf fehlt',
        'Der lokal gespeicherte Entwurf ist nicht mehr verfügbar.',
      ),
    );
    alert.mockRestore();
  });

  it('meldet Fehler beim Laden eines Importentwurfs', async () => {
    mockParams = { importDraftId: 'draft-1' };
    mockLoadRecipeImportDrafts.mockRejectedValueOnce(new Error('storage failed'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await renderScreen();

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'Importentwurf konnte nicht geöffnet werden',
        'storage failed',
      ),
    );
    alert.mockRestore();
  });

  it('rendert Schritt 1 des Rezept-Wizards mit Basisfeldern', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Rezept erstellen' })).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Rezepttitel')).toBeTruthy();
    expect(screen.getByText('Weiter')).toBeTruthy();
  });

  it('navigiert zu Schritt 2 wenn Titel eingegeben ist', async () => {
    const user = userEvent.setup();
    await renderScreen();

    const titleInput = screen.getByLabelText('Titel');
    await user.paste(titleInput, 'Pasta Pesto');

    const nextBtn = screen.getByRole('button', { name: 'Weiter' });
    await user.press(nextBtn);

    expect(screen.getByRole('header', { name: 'Gruppen und Zutaten' })).toBeOnTheScreen();
  });

  it('zeigt einen feldbezogenen Zod-Fehler für eine ungültige Kochzeit', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.paste(screen.getByLabelText('Titel'), 'Suppe');
    await user.paste(screen.getByLabelText('Kochzeit in Minuten'), '12.5');
    await user.press(screen.getByRole('button', { name: 'Weiter' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Die Kochzeit muss eine ganze Zahl sein.',
    );
    expect(screen.getByRole('header', { name: 'Rezeptdetails' })).toBeOnTheScreen();
  });

  it('übergibt beim Speichern ausschließlich die von Zod validierte Payload', async () => {
    const user = userEvent.setup();
    mockParams = { importDraftId: 'draft-1' };
    await renderScreen();

    await user.paste(screen.getByLabelText('Titel'), '  Pasta Pesto  ');
    await user.paste(screen.getByLabelText('Kochzeit in Minuten'), '30');
    await user.paste(screen.getByLabelText('Hashtags'), '#Schnell');
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(mockCreateRecipeMutateAsync).toHaveBeenCalledTimes(1));
    expect(mockCompleteRecipeImportDraft).toHaveBeenCalledWith('user-1', 'draft-1', 'rec-1');
    expect(mockCreateRecipeMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        household_id: 'hh-1',
        title: 'Pasta Pesto',
        created_by: 'user-1',
        cook_time_minutes: 30,
        hashtags: ['schnell'],
      }),
    );
  });

  it('zeigt einen verständlichen Fehler, wenn das Speichern fehlschlägt', async () => {
    const user = userEvent.setup();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockCreateRecipeMutateAsync.mockRejectedValueOnce(new Error('Speicher nicht verfügbar'));
    await renderScreen();

    await user.paste(screen.getByLabelText('Titel'), 'Pasta Pesto');
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(alert).toHaveBeenCalledWith('Fehler', 'Speicher nicht verfügbar'));
    alert.mockRestore();
  });

  it('speichert Zutat, Titelbild und Schrittbild beim Anlegen eines Rezepts', async () => {
    const user = userEvent.setup();
    jest
      .mocked(pickRecipeImage)
      .mockResolvedValueOnce('file:///cover.jpg')
      .mockResolvedValueOnce('file:///step.jpg');
    jest.mocked(uploadRecipeCoverImage).mockResolvedValueOnce('hh-1/cover.jpg');
    jest.mocked(uploadRecipeStepImage).mockResolvedValueOnce('hh-1/step/image.jpg');
    await renderScreen();

    await user.press(screen.getByText('Titelbild hinzufügen'));
    await user.paste(screen.getByLabelText('Titel'), 'Tomatensuppe');
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Gruppe hinzufügen' }));
    const groupName = screen.getAllByLabelText('Gruppenname')[1];
    await user.clear(groupName);
    await user.type(groupName, 'Garnitur');
    await user.press(screen.getAllByText('+ Zutat hinzufügen')[1]);
    await user.press(screen.getAllByRole('button', { name: 'Zutat löschen' })[2]);
    await user.press(screen.getAllByRole('button', { name: 'Zutaten-Gruppe entfernen' })[1]);
    await user.paste(screen.getByLabelText('Zutat'), 'Tomaten');
    await user.press(screen.getByRole('button', { name: 'Testprodukt auswählen' }));
    await user.paste(screen.getByLabelText('Menge'), '100');
    await user.press(screen.getByRole('button', { name: 'Einheit ändern' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.paste(screen.getByPlaceholderText(/Was ist in Schritt 1 zu tun/), 'Tomate waschen');
    await user.press(screen.getByText('+ Bild hinzufügen'));
    expect(await screen.findByText('Bild 1 im Text einfügen')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(mockSaveRecipePublicationMutateAsync).toHaveBeenCalledTimes(1));
    expect(mockCreateRecipeMutateAsync).not.toHaveBeenCalled();
    const saveInput = mockSaveRecipePublicationMutateAsync.mock.calls[0]?.[0];
    expect(saveInput).toEqual(
      expect.objectContaining({
        householdId: 'hh-1',
        publication: expect.objectContaining({
          snapshot: expect.objectContaining({
            title: 'Tomatensuppe',
            instructions: null,
            components: [expect.objectContaining({ name: 'Zutaten' })],
            items: [expect.objectContaining({ productId: 'product-1', quantity: 100, unit: 'kg' })],
            steps: [expect.objectContaining({ text: 'Tomate waschen' })],
          }),
        }),
      }),
    );
    expect(saveInput.mutations.map(({ entity }: { entity: string }) => entity)).toEqual([
      'recipes',
      'recipe_components',
      'recipe_component_items',
      'recipe_steps',
      'recipe_step_images',
    ]);
    const [recipe, , , step, image] = saveInput.mutations;
    expect(uploadRecipeCoverImage).toHaveBeenCalledWith(
      'file:///cover.jpg',
      'hh-1',
      saveInput.recipeId,
    );
    expect(recipe.payload.cover_image_path).toBe('hh-1/cover.jpg');
    expect(uploadRecipeStepImage).toHaveBeenCalledWith(
      'file:///step.jpg',
      'hh-1',
      step.entityId,
      image.entityId,
    );
    expect(image.payload).toMatchObject({
      step_id: step.entityId,
      recipe_id: saveInput.recipeId,
      storage_path: 'hh-1/step/image.jpg',
    });
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: saveInput.recipeId },
    });
  });

  it('aktualisiert bestehende Zutaten und löscht entfernte Schritte', async () => {
    const user = userEvent.setup();
    mockRecipeData = {
      recipe: {
        id: 'recipe-existing',
        household_id: 'hh-1',
        title: 'Pasta',
        instructions: null,
        cover_image_path: null,
        cook_time_minutes: 15,
        difficulty: null,
        dish_types: [],
        dietary_tags: [],
        hashtags: [],
        default_servings: 2,
      },
      components: [
        {
          id: 'component-1',
          recipe_id: 'recipe-existing',
          name: 'Zutaten',
          serving_grams: 100,
        },
      ],
      items: [
        {
          id: 'item-1',
          component_id: 'component-1',
          product_id: 'product-1',
          sub_component_id: null,
          grams: 100,
          quantity: 100,
          unit: 'g',
          sourceText: 'Tomate',
          ingredientSource: {
            source: 'product_label',
            sourceId: '400123',
            sourceUrl: 'https://world.openfoodfacts.org/product/400123',
            sourceVersion: '2026-11-09T00:00:00.000Z',
            license: 'ODbL',
          },
          ingredientMapping: {
            version: 1,
            status: 'verified',
            ingredientIds: ['12345678-1234-1234-1234-123456789012'],
            complete: true,
            source: 'product_label',
            sourceId: '400123',
            sourceUrl: 'https://world.openfoodfacts.org/product/400123',
            sourceVersion: '2026-11-09T00:00:00.000Z',
            license: 'ODbL',
            evidenceSnapshot: 'Tomate',
            reviewedAt: '2026-11-10T00:00:00.000Z',
            reviewedBy: 'tester',
          },
          mappingEvidenceSnapshot: 'Tomate',
        },
      ],
      productsById: new Map([
        [
          'product-1',
          {
            id: 'product-1',
            name: 'Tomate',
            barcode: '400123',
            source: 'off',
            updated_at: '2026-11-10T00:00:00.000Z',
            off_last_modified_at: '2026-11-09T00:00:00.000Z',
          },
        ],
      ]),
      steps: [
        {
          id: 'step-1',
          recipe_id: 'recipe-existing',
          position: 0,
          text: 'Tomaten waschen',
          image_path: null,
          timer_minutes: null,
          ingredientIds: [],
          images: [
            {
              id: 'image-1',
              step_id: 'step-1',
              recipe_id: 'recipe-existing',
              household_id: 'hh-1',
              storage_path: 'steps/one.jpg',
              position: 0,
            },
          ],
        },
        {
          id: 'step-2',
          recipe_id: 'recipe-existing',
          position: 1,
          text: 'Tomaten schneiden',
          image_path: 'steps/two.jpg',
          timer_minutes: null,
          ingredientIds: [],
          images: [],
        },
      ],
    };
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getAllByRole('button', { name: 'Schritt löschen' })[1]);
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(mockUpdateRecipeMutateAsync).toHaveBeenCalledTimes(1));
    expect(mockCreateRecipeMutateAsync).not.toHaveBeenCalled();
    expect(mockUpdateComponentMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'component-1',
        recipe_id: 'recipe-existing',
        serving_grams: 100,
      }),
    );
    expect(mockUpdateItemMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'item-1',
        recipe_id: 'recipe-existing',
        grams: 100,
        quantity: 100,
        unit: 'g',
      }),
    );
    expect(mockDeleteStepMutateAsync).toHaveBeenCalledWith({
      id: 'step-2',
      recipe_id: 'recipe-existing',
      household_id: 'hh-1',
    });
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'recipe-existing' },
    });
  });

  it('verändert ein bestehendes Rezept nicht wenn eine Zutat ungültig ist', async () => {
    const user = userEvent.setup();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockRecipeData = {
      recipe: {
        id: 'recipe-existing',
        household_id: 'hh-1',
        title: 'Pasta',
        instructions: null,
        cover_image_path: null,
        cook_time_minutes: null,
        difficulty: null,
        dish_types: [],
        dietary_tags: [],
        hashtags: [],
        default_servings: 4,
      },
      components: [{ id: 'component-1', name: 'Zutaten', serving_grams: 100 }],
      items: [
        {
          id: 'item-1',
          component_id: 'component-1',
          product_id: 'product-1',
          sub_component_id: null,
          grams: 100,
          quantity: 100,
          unit: 'g',
          sourceText: 'Tomate',
          ingredientSource: {
            source: 'product_label',
            sourceId: '400123',
            sourceUrl: 'https://world.openfoodfacts.org/product/400123',
            sourceVersion: '2026-11-09T00:00:00.000Z',
            license: 'ODbL',
          },
          ingredientMapping: {
            version: 1,
            status: 'verified',
            ingredientIds: ['12345678-1234-1234-1234-123456789012'],
            complete: true,
            source: 'product_label',
            sourceId: '400123',
            sourceUrl: 'https://world.openfoodfacts.org/product/400123',
            sourceVersion: '2026-11-09T00:00:00.000Z',
            license: 'ODbL',
            evidenceSnapshot: 'Tomate',
            reviewedAt: '2026-11-10T00:00:00.000Z',
            reviewedBy: 'tester',
          },
          mappingEvidenceSnapshot: 'Tomate',
        },
      ],
      productsById: new Map([['product-1', { id: 'product-1', name: 'Mehl' }]]),
      steps: [],
    };
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.clear(screen.getByPlaceholderText('Menge'));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Weiter' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(alert).toHaveBeenCalledWith('Zutaten prüfen', expect.any(String)));
    expect(mockUpdateRecipeMutateAsync).not.toHaveBeenCalled();
    expect(mockCompleteRecipeImportDraft).not.toHaveBeenCalled();
    expect(screen.getByRole('header', { name: 'Gruppen und Zutaten' })).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('fragt vor dem Verwerfen eines begonnenen Rezepts nach Bestätigung', async () => {
    const user = userEvent.setup();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderScreen();

    await user.paste(screen.getByLabelText('Titel'), 'Pasta');
    await user.press(screen.getByRole('button', { name: 'Zurück' }));

    expect(alert).toHaveBeenCalledWith(
      'Änderungen verwerfen?',
      'Deine Eingaben gehen verloren.',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Zurück', style: 'cancel' }),
        expect.objectContaining({ text: 'Verwerfen', style: 'destructive' }),
      ]),
    );
    const actions = jest.mocked(alert).mock.calls.at(-1)?.[2];
    actions?.find((action) => action.text === 'Verwerfen')?.onPress?.();
    expect(mockBack).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it('verlässt den leeren Rezeptentwurf ohne Verwerfungsdialog', async () => {
    const user = userEvent.setup();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Zurück' }));

    expect(alert).not.toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });
});
