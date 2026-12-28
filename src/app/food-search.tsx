import { FoodSearchScreen } from '@/features/calorie-tracking/food-search-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function FoodSearchRoute() {
  return (
    <DiaryGate>
      <FoodSearchScreen />
    </DiaryGate>
  );
}
