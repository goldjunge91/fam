import type { QueryClient } from '@tanstack/react-query';

export function invalidateShoppingListQueries(queryClient: QueryClient, householdId: string): void {
  queryClient.invalidateQueries({ queryKey: ['shopping_list_items', householdId] });
  queryClient.invalidateQueries({ queryKey: ['meal-plan-shopping-needs'] });
  queryClient.invalidateQueries({ queryKey: ['recipe-shopping-needs'] });
  queryClient.invalidateQueries({ queryKey: ['sync-status'] });
}
