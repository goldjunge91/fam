import { ModuleGate } from '@/components/module-gate';
import { GoalSetupScreen } from '@/features/calorie-tracking/goal-setup-screen';
import { DiaryGate } from '@/features/profile/diary-consent';

export default function GoalsRoute() {
  return (
    <ModuleGate feature="calories">
      <DiaryGate>
        <GoalSetupScreen />
      </DiaryGate>
    </ModuleGate>
  );
}
