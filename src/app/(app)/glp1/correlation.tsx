import { CorrelationScreen } from '@/features/glp1/screens/correlation-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function CorrelationRoute() {
  return (
    <DiaryGate>
      <CorrelationScreen />
    </DiaryGate>
  );
}
