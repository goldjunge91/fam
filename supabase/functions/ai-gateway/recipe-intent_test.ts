import { assertEquals } from 'jsr:@std/assert@1';
import { asksToCreateAnotherRecipe, classifyAssistantRecipeIntent } from './recipe-intent.ts';

Deno.test('classifies new recipe variants separately from saved recipe references', () => {
  assertEquals(
    asksToCreateAnotherRecipe('Create a new version of this recipe using my pantry.'),
    true,
  );
  assertEquals(
    classifyAssistantRecipeIntent(
      'Create a new version of this recipe using my pantry.',
      true,
      false,
    ),
    'new_recipe',
  );
  assertEquals(classifyAssistantRecipeIntent('Make me a frittata', true, false), 'new_recipe');
  assertEquals(classifyAssistantRecipeIntent('Koche etwas.', true, false), 'new_recipe');
  assertEquals(
    classifyAssistantRecipeIntent('Was kann ich kochen?', true, false),
    'recommendation',
  );
  assertEquals(classifyAssistantRecipeIntent('Rührei für zwei.', true, false), 'new_recipe');
  assertEquals(classifyAssistantRecipeIntent('Ich möchte Rührei.', true, false), 'new_recipe');
  assertEquals(
    classifyAssistantRecipeIntent('I would like scrambled eggs.', true, false),
    'new_recipe',
  );
  assertEquals(
    classifyAssistantRecipeIntent('Ich möchte eine neue Variante dieses Rezepts.', true, false),
    'new_recipe',
  );
  assertEquals(
    classifyAssistantRecipeIntent('I want a new version of this recipe.', true, false),
    'new_recipe',
  );
  assertEquals(classifyAssistantRecipeIntent('Show me this recipe.', true, false), 'saved_recipe');
  assertEquals(
    classifyAssistantRecipeIntent('Zeig mir ein Rezept mit Brokkoli.', true, false),
    'recipe_search',
  );
  assertEquals(
    classifyAssistantRecipeIntent(
      'What ingredients are still missing for this recipe?',
      true,
      true,
    ),
    'saved_recipe',
  );
  assertEquals(
    classifyAssistantRecipeIntent('Show me a recipe with tomatoes.', true, false),
    'recipe_search',
  );
  assertEquals(
    classifyAssistantRecipeIntent('What can I cook today?', true, false),
    'recommendation',
  );
  assertEquals(
    classifyAssistantRecipeIntent('Ich hätte gern eine Eierpfanne.', true, false),
    'new_recipe',
  );
  assertEquals(
    classifyAssistantRecipeIntent('Frittata for breakfast, please.', true, false),
    'new_recipe',
  );
  assertEquals(
    classifyAssistantRecipeIntent('How many eggs are in the pantry?', false, false),
    'other',
  );
});
