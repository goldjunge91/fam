import { ModuleGate } from '@/components/module-gate';
import { DiaryScreen } from '@/features/calorie-tracking/diary-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function DiaryRoute() {
  return (
    <ModuleGate feature="calories">
      <DiaryGate>
        <DiaryScreen />
      </DiaryGate>
    </ModuleGate>
  );
}
