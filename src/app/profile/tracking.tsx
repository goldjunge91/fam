import { ModuleGate } from '@/components/module-gate';
import { DiaryGate } from '@/features/profile/diary-consent';
import { TrackingScreen } from '@/features/profile/tracking-screen';

export default function TrackingPage() {
  return (
    <ModuleGate feature="calories">
      <DiaryGate>
        <TrackingScreen />
      </DiaryGate>
    </ModuleGate>
  );
}
