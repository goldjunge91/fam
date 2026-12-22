import { router, useLocalSearchParams } from 'expo-router';

import { PlusAndAiScreen } from '@/features/premium/plus-and-ai-screen';

export default function PlusAndAiRoute() {
  const { tier } = useLocalSearchParams<{ tier?: string }>();
  return (
    <PlusAndAiScreen
      tier={tier === 'ai' ? 'ai' : 'plus'}
      onTierChange={(nextTier) => router.setParams({ tier: nextTier })}
    />
  );
}
