import {
  AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS,
  AI_ASSISTANT_RECIPE_INTENT_CASES,
  AI_ASSISTANT_RECIPE_STOCK_CHECK_CASES,
} from '../../../test/contracts/ai-assistant-recipe-intent';
import {
  isRecipeFollowupText,
  isRecipeInventoryCheckText,
  isRecipeRequestText,
  isShoppingListActionText,
} from './recipe-shopping-mode';

describe('shared app and gateway recipe intent examples', () => {
  it.each(AI_ASSISTANT_RECIPE_INTENT_CASES)(
    'classifies "$message" consistently',
    ({ message, requiresRecipeChoice }) => {
      expect(isRecipeRequestText(message)).toBe(requiresRecipeChoice);
    },
  );

  it('asks before turning a named meal into a recipe request', () => {
    expect(isRecipeRequestText('Frittata for breakfast, please.')).toBe(true);
  });
});

describe('recipe follow-up detection', () => {
  it('recognizes ingredient exclusions in German and English', () => {
    expect(isRecipeFollowupText('ohne Ei')).toBe(true);
    expect(isRecipeFollowupText('without eggs')).toBe(true);
    expect(isRecipeFollowupText('Welche Mengen fehlen noch?')).toBe(true);
    expect(isRecipeFollowupText('Which quantities are still missing?')).toBe(true);
  });
});

describe('saved recipe stock checks', () => {
  it.each(AI_ASSISTANT_RECIPE_STOCK_CHECK_CASES)(
    'recognizes "$message" as a stock check',
    ({ message }) => {
      expect(isRecipeInventoryCheckText(message)).toBe(true);
    },
  );

  it.each(AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS)(
    'keeps "$message" on the general inventory path',
    (message) => {
      expect(isRecipeInventoryCheckText(message)).toBe(false);
    },
  );

  it.each(AI_ASSISTANT_GENERAL_INVENTORY_QUESTIONS)(
    'does not ask for a recipe-shopping choice for "$message"',
    (message) => {
      expect(isRecipeRequestText(message)).toBe(false);
    },
  );

  it.each([
    'Add the missing ingredients to the shopping list',
    'Setz die fehlenden Zutaten auf die Einkaufsliste',
    'Setze alle Zutaten auf die Einkaufsliste',
    'What is missing from the shopping list?',
  ])('does not route shopping-list requests into the stock-check flow: %s', (message) => {
    expect(isRecipeInventoryCheckText(message)).toBe(false);
  });

  it.each([
    'Add the missing ingredients to the shopping list',
    'Setz die fehlenden Zutaten auf die Einkaufsliste',
    'Setze alle Zutaten auf die Einkaufsliste',
  ])('recognizes shopping-list actions: %s', (message) => {
    expect(isShoppingListActionText(message)).toBe(true);
  });
});
