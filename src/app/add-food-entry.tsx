import { AddFoodEntryScreen } from '@/features/calorie-tracking/add-food-entry-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function AddFoodEntryRoute() {
  return (
    <DiaryGate>
      <AddFoodEntryScreen />
    </DiaryGate>
  );
}
