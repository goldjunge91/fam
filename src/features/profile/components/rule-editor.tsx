import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Switch, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Txt } from '@/constants/ui';
import { FoodRulesSummary } from '@/features/profile/components/food-rules-summary';
import {
  ALLERGY_PRESETS,
  INTOLERANCE_PRESETS,
  type ProfileFoodRules,
} from '@/features/profile/domain/food-rules';
import {
  needsHealthConsent,
  profileFoodRulesQueryKey,
  type SavedRules,
  saveProfileFoodRules,
  useProfileFoodRules,
} from '@/features/profile/food-rules-api';
import { FoodRuleSelectionSheet } from '@/features/profile/sheets/food-rule-selection-sheet';

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.space.md },
  choice: { flexDirection: 'row', alignItems: 'center', gap: theme.space.md },
  label: { flex: 1 },
}));

export function ConsentChoice({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.choice}>
      <Txt variant="body" style={styles.label}>
        {label}
      </Txt>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} />
    </View>
  );
}

type Target = { userId: string; childId?: string };
export function RuleEditor({ userId, childId }: Target) {
  const { t } = useTranslation();
  const query = useProfileFoodRules(userId, childId);
  if (query.isError)
    return (
      <Button
        variant="secondary"
        title={t('profile.health.retry')}
        onPress={() => void query.refetch()}
      />
    );
  if (!query.data || !query.isFetchedAfterMount || query.isFetching)
    return <Txt variant="body">{t('household.children.loading')}</Txt>;
  return (
    <RuleForm
      key={JSON.stringify([userId, childId, query.data.revision])}
      initial={query.data}
      userId={userId}
      childId={childId}
    />
  );
}

function RuleForm({ userId, childId, initial }: Target & { initial: SavedRules }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [foodRules, setFoodRules] = useState<ProfileFoodRules>(initial);
  const [activeFoodRule, setActiveFoodRule] = useState<keyof ProfileFoodRules | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sensitive = needsHealthConsent(foodRules);
  const changed =
    foodRules.allergies !== initial.allergies || foodRules.intolerances !== initial.intolerances;
  const needsChoice = sensitive && (changed || !initial.consent);
  const canSave = !sensitive || ((!needsChoice || accepted) && (!childId || guardian));
  const key = profileFoodRulesQueryKey(userId, childId);
  async function save(rules: ProfileFoodRules) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const revision = await saveProfileFoodRules(userId, rules, {
        revision: initial.revision,
        childId,
        guardian,
        accepted: !needsChoice || accepted,
      });
      await client.cancelQueries({ queryKey: key });
      client.setQueryData(key, { ...rules, revision, consent: needsHealthConsent(rules) });
      Alert.alert(
        t('profile.edit.successTitle'),
        t(
          needsHealthConsent(initial) && !needsHealthConsent(rules)
            ? 'profile.health.withdrawn'
            : 'profile.edit.successMessage',
        ),
      );
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  function withdraw() {
    Alert.alert(t('profile.health.withdraw'), t('profile.health.confirm'), [
      { text: t('household.children.cancel'), style: 'cancel' },
      {
        text: t('profile.health.withdraw'),
        style: 'destructive',
        onPress: () =>
          void save({ allergies: [], intolerances: [], dislikedFoods: initial.dislikedFoods }),
      },
    ]);
  }
  return (
    <View style={styles.group}>
      <Txt variant="body">
        {t(childId ? 'profile.health.childNotice' : 'profile.health.ownNotice')}
      </Txt>
      <FoodRulesSummary
        rules={foodRules}
        onSelect={(kind) => {
          if (!busy) setActiveFoodRule(kind);
        }}
      />
      {initial.consent && <Txt variant="body">{t('profile.health.active')}</Txt>}
      {childId && sensitive && (
        <ConsentChoice
          label={t('profile.health.guardian')}
          value={guardian}
          onChange={setGuardian}
        />
      )}
      {needsChoice && (
        <ConsentChoice
          label={t(childId ? 'profile.health.childPermission' : 'profile.health.permission')}
          value={accepted}
          onChange={setAccepted}
        />
      )}
      <Button
        title={t(
          !sensitive && needsHealthConsent(initial)
            ? 'profile.health.remove'
            : 'profile.health.save',
        )}
        disabled={!canSave || busy}
        loading={busy}
        onPress={() => void save(foodRules)}
      />
      {needsChoice && !needsHealthConsent(initial) && (
        <Button
          title={t('profile.health.only')}
          variant="secondary"
          disabled={busy}
          onPress={() =>
            void save({ allergies: [], intolerances: [], dislikedFoods: foodRules.dislikedFoods })
          }
        />
      )}
      {needsHealthConsent(initial) && (
        <Button
          title={t(initial.consent ? 'profile.health.withdraw' : 'profile.health.remove')}
          variant="danger"
          disabled={busy}
          onPress={withdraw}
        />
      )}
      {error && (
        <>
          <Txt variant="body">{t('profile.health.error')}</Txt>
          <Button
            variant="secondary"
            title={t('profile.health.retry')}
            onPress={() => void client.invalidateQueries({ queryKey: key })}
          />
        </>
      )}
      <FoodRuleSelectionSheet
        visible={activeFoodRule === 'allergies'}
        title={t('profile.foodRules.allergies')}
        inputLabel={t('profile.foodRules.searchAllergy')}
        presets={ALLERGY_PRESETS}
        value={foodRules.allergies}
        onApply={(allergies) => setFoodRules((current) => ({ ...current, allergies }))}
        onClose={() => setActiveFoodRule(null)}
      />
      <FoodRuleSelectionSheet
        visible={activeFoodRule === 'intolerances'}
        title={t('profile.foodRules.intolerances')}
        inputLabel={t('profile.foodRules.searchIntolerance')}
        presets={INTOLERANCE_PRESETS}
        value={foodRules.intolerances}
        onApply={(intolerances) => setFoodRules((current) => ({ ...current, intolerances }))}
        onClose={() => setActiveFoodRule(null)}
      />
      <FoodRuleSelectionSheet
        visible={activeFoodRule === 'dislikedFoods'}
        title={t('profile.foodRules.dislikedFoods')}
        inputLabel={t('profile.foodRules.addFood')}
        presets={[]}
        value={foodRules.dislikedFoods}
        onApply={(selections) =>
          setFoodRules((current) => ({
            ...current,
            dislikedFoods: selections.filter((selection) => selection.source === 'custom'),
          }))
        }
        onClose={() => setActiveFoodRule(null)}
      />
    </View>
  );
}
