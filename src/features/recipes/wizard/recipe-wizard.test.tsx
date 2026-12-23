import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import type React from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colorsLight } from '@/components/theme';
import { RecipeWizardStepBasics } from '@/features/recipes/wizard/recipe-wizard-step-basics';
import { RecipeWizardStepPreview } from '@/features/recipes/wizard/recipe-wizard-step-preview';
import { RecipeWizardStepSteps } from '@/features/recipes/wizard/recipe-wizard-step-steps';
import type { IngredientComponentGroup, WizardStepItem } from '@/features/recipes/wizard/types';
import { RECIPE_FORM_DEFAULTS, type RecipeFormValues } from '@/lib/db/zod/recipe-form-schema.zod';

jest.mock('@/features/recipes/data/household-recipe-images', () => ({
  pickRecipeImage: jest.fn(),
  useRecipeStepImageUrl: (path: string | null) => ({
    data: path ? `https://example.com/${path}` : null,
  }),
}));

jest.mock('@/features/product-search/hooks/use-product-search', () => ({
  useProductSearch: () => ({
    results: [],
    searching: false,
    loadingMore: false,
    failed: false,
    hasMore: false,
    searched: false,
    loadMore: jest.fn(),
    searchOnline: jest.fn(),
    retry: jest.fn(),
  }),
}));

jest.mock('@/features/product-search/preferred-market', () => ({
  usePreferredProductMarketName: () => null,
}));

jest.mock('@/features/recipes/hooks/use-food-ingredients', () => ({
  useFoodIngredients: () => ({ data: [], isError: false, isFetching: false }),
}));

describe('Recipe Wizard Steps', () => {
  const dummyComponents: IngredientComponentGroup[] = [
    {
      id: 'comp-1',
      title: 'Hauptzutaten',
      existingComponentId: null,
      items: [
        {
          id: 'ing-1',
          product: null,
          productQuery: 'Linsen',
          quantity: '200',
          unit: 'g',
          notConvertible: false,
          existingItemId: null,
          existingProductId: null,
        },
      ],
    },
  ];

  const dummySteps: WizardStepItem[] = [
    {
      id: 'step-1',
      serverId: null,
      text: 'Zwiebeln schneiden',
      localImageUris: [],
      existingImages: [],
      timerMinutes: null,
      ingredientIds: ['ing-1'],
    },
  ];

  const existingImageStep: WizardStepItem = {
    ...dummySteps[0],
    id: 'step-existing-image',
    serverId: 'step-existing-image',
    existingImages: [{ id: null, storagePath: 'hh-1/step-existing-image.jpg', position: 0 }],
  };

  async function renderWithProviders(component: React.ReactElement) {
    const queryClient = new QueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 47, left: 0, right: 0, bottom: 34 },
          }}>
          {component}
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  }

  describe('RecipeWizardStepBasics', () => {
    it('rendert Basisfelder und navigiert zu Schritt 2', async () => {
      const user = userEvent.setup();
      const onNext = jest.fn();
      const onCancel = jest.fn();

      function BasicsHarness() {
        const { control } = useForm<RecipeFormValues>({
          defaultValues: {
            ...RECIPE_FORM_DEFAULTS,
            title: 'Linsensuppe',
            description: 'Klassische Linsensuppe',
            cookTimeMinutes: '30',
            difficulty: 'easy',
            dishTypes: ['dinner'],
            dietaryTags: ['vegan'],
            hashtagsInput: '#suppe #vegan',
          },
        });

        return (
          <RecipeWizardStepBasics
            mode="details"
            control={control}
            coverPreviewUri={null}
            onPickCover={jest.fn()}
            components={dummyComponents}
            onAddIngredient={jest.fn()}
            onRemoveIngredient={jest.fn()}
            onSelectProduct={jest.fn()}
            onUpdateIngredientQuery={jest.fn()}
            onUpdateQuantity={jest.fn()}
            onUpdateUnit={jest.fn()}
            onAddComponentGroup={jest.fn()}
            onUpdateComponentTitle={jest.fn()}
            onRemoveComponentGroup={jest.fn()}
            saving={false}
            onNext={onNext}
            onCancel={onCancel}
          />
        );
      }

      await renderWithProviders(<BasicsHarness />);

      expect(screen.getByDisplayValue('Linsensuppe')).toBeTruthy();
      expect(screen.getByDisplayValue('30')).toBeTruthy();

      const nextBtn = screen.getByRole('button', { name: 'Weiter' });
      await user.press(nextBtn);

      expect(onNext).toHaveBeenCalled();
    });

    it('zeigt den Akzent-Rahmen für Gruppenname, Zutatensuche und Menge bei Fokus', async () => {
      function IngredientsHarness() {
        const { control } = useForm<RecipeFormValues>({ defaultValues: RECIPE_FORM_DEFAULTS });

        return (
          <RecipeWizardStepBasics
            mode="ingredients"
            control={control}
            coverPreviewUri={null}
            onPickCover={jest.fn()}
            components={dummyComponents}
            onAddIngredient={jest.fn()}
            onRemoveIngredient={jest.fn()}
            onSelectProduct={jest.fn()}
            onUpdateIngredientQuery={jest.fn()}
            onUpdateQuantity={jest.fn()}
            onUpdateUnit={jest.fn()}
            onAddComponentGroup={jest.fn()}
            onUpdateComponentTitle={jest.fn()}
            onRemoveComponentGroup={jest.fn()}
            saving={false}
            onNext={jest.fn()}
            onCancel={jest.fn()}
          />
        );
      }

      await renderWithProviders(<IngredientsHarness />);

      const groupTitle = screen.getByPlaceholderText('Gruppenname, z. B. Für den Teig');
      const ingredientSearch = screen.getByPlaceholderText('Zutat suchen…');
      const quantity = screen.getByPlaceholderText('Menge');

      expect(groupTitle).toHaveStyle({ borderColor: colorsLight.border });
      expect(ingredientSearch).toHaveStyle({ borderColor: colorsLight.border });
      expect(quantity).toHaveStyle({ borderColor: colorsLight.border });

      await fireEvent(groupTitle, 'focus');
      expect(groupTitle).toHaveStyle({ borderColor: colorsLight.accent });

      await fireEvent(ingredientSearch, 'focus');
      expect(ingredientSearch).toHaveStyle({ borderColor: colorsLight.accent });

      await fireEvent(quantity, 'focus');
      expect(quantity).toHaveStyle({ borderColor: colorsLight.accent });
    });
  });

  describe('RecipeWizardStepSteps', () => {
    it('erlaubt Hinzufügen von Arbeitsschritten', async () => {
      const user = userEvent.setup();
      const onNext = jest.fn();
      const onBack = jest.fn();

      await renderWithProviders(
        <RecipeWizardStepSteps
          steps={dummySteps}
          onStepsChange={jest.fn()}
          components={dummyComponents}
          onBack={onBack}
          onNext={onNext}
        />,
      );

      expect(screen.getByRole('header', { name: 'Zubereitungsschritte' })).toBeTruthy();
      expect(screen.getByDisplayValue('Zwiebeln schneiden')).toBeTruthy();

      const nextBtn = screen.getByText('Weiter');
      await user.press(nextBtn);

      expect(onNext).toHaveBeenCalled();
    });

    it('zeigt beim Bearbeiten ein bereits gespeichertes Schrittbild', async () => {
      await renderWithProviders(
        <RecipeWizardStepSteps
          steps={[existingImageStep]}
          onStepsChange={jest.fn()}
          components={dummyComponents}
          onBack={jest.fn()}
          onNext={jest.fn()}
        />,
      );

      expect(screen.getByTestId('recipe-step-image-step-existing-image')).toBeOnTheScreen();
    });

    it('fügt ein Bild an der aktuellen Textposition ein', async () => {
      const user = userEvent.setup();

      function StepsHarness() {
        const [steps, setSteps] = useState([existingImageStep]);
        return (
          <RecipeWizardStepSteps
            steps={steps}
            onStepsChange={setSteps}
            components={dummyComponents}
            onBack={jest.fn()}
            onNext={jest.fn()}
          />
        );
      }

      await renderWithProviders(<StepsHarness />);
      await user.press(screen.getByText('Bild 1 im Text einfügen'));

      expect(screen.getByDisplayValue('Zwiebeln schneiden[[Bild 1]]')).toBeOnTheScreen();
    });
  });

  describe('RecipeWizardStepPreview', () => {
    it('zeigt Zusammenfassung und Speichern-Button', async () => {
      const user = userEvent.setup();
      const onSave = jest.fn();
      const onBack = jest.fn();

      await renderWithProviders(
        <RecipeWizardStepPreview
          coverPreviewUri={null}
          title="Linsensuppe"
          description="Klassische Linsensuppe"
          cookTimeMinutes="30"
          defaultServings={4}
          difficulty="easy"
          dishTypes={['dinner']}
          dietaryTags={['vegan']}
          hashtagsInput="#suppe #vegan"
          components={dummyComponents}
          steps={dummySteps}
          saving={false}
          onSave={onSave}
          onBack={onBack}
        />,
      );

      expect(screen.getByRole('header', { name: 'Linsensuppe' })).toBeTruthy();
      expect(screen.getByText('Klassische Linsensuppe')).toBeTruthy();

      const saveBtn = screen.getByText('Speichern');
      await user.press(saveBtn);

      expect(onSave).toHaveBeenCalled();
    });

    it('zeigt gespeicherte Schrittbilder auch in der Vorschau', async () => {
      const user = userEvent.setup();
      await renderWithProviders(
        <RecipeWizardStepPreview
          coverPreviewUri={null}
          title="Linsensuppe"
          description="Klassische Linsensuppe"
          cookTimeMinutes="30"
          defaultServings={4}
          difficulty="easy"
          dishTypes={['dinner']}
          dietaryTags={['vegan']}
          hashtagsInput="#suppe #vegan"
          components={dummyComponents}
          steps={[existingImageStep]}
          saving={false}
          onSave={jest.fn()}
          onBack={jest.fn()}
        />,
      );

      await user.press(screen.getByRole('tab', { name: 'Anleitung' }));
      expect(screen.getByTestId('recipe-preview-step-image-step-existing-image')).toBeOnTheScreen();
    });

    it('rendert ein Bild an der im Schritttext gesetzten Position', async () => {
      const user = userEvent.setup();

      await renderWithProviders(
        <RecipeWizardStepPreview
          coverPreviewUri={null}
          title="Linsensuppe"
          description="Klassische Linsensuppe"
          cookTimeMinutes="30"
          defaultServings={4}
          difficulty="easy"
          dishTypes={['dinner']}
          dietaryTags={['vegan']}
          hashtagsInput="#suppe #vegan"
          components={dummyComponents}
          steps={[{ ...existingImageStep, text: 'Zwiebeln schneiden [[Bild 1]]' }]}
          saving={false}
          onSave={jest.fn()}
          onBack={jest.fn()}
        />,
      );

      await user.press(screen.getByRole('tab', { name: 'Anleitung' }));

      expect(screen.getByTestId('recipe-preview-step-image-step-existing-image')).toBeOnTheScreen();
      expect(screen.queryByText('[[Bild 1]]')).not.toBeOnTheScreen();
    });
  });
});
