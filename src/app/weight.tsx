import { WeightTrackingScreen } from '@/features/calorie-tracking/weight-tracking-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function WeightRoute() {
  return (
    <DiaryGate>
      <WeightTrackingScreen />
    </DiaryGate>
  );
}
