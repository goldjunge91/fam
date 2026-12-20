import { FlashList } from '@shopify/flash-list';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Divider, Press, Txt } from '@/constants/ui';
import { useHouseholdMembers } from '@/features/household/api';
import { getShortUnitLabel } from '@/lib/units';
import type { PurchaseMemory } from '../domain-logik/purchase-memory';
import { usePurchaseAction } from '../hooks/use-purchase-memory';
import { RestockSuggestions } from './restock-suggestions';

export type PurchaseTab = 'list' | 'suggestions' | 'history';
export type PurchaseAction = ReturnType<typeof usePurchaseAction>;

type Props = {
  tab: Exclude<PurchaseTab, 'list'>;
  householdId: string;
  userId?: string;
  memory?: PurchaseMemory;
  readError: boolean;
  bottom: number;
  onAdded: () => void;
  reload: () => void;
};

export function PurchaseMemoryPanel({
  tab,
  householdId,
  userId,
  memory,
  readError,
  bottom,
  onAdded,
  reload,
}: Props) {
  const { t } = useTranslation();
  const action = usePurchaseAction(householdId, userId);
  const retry = () => action.mutate({ kind: 'retry' }, { onSettled: reload });
  if (readError || !memory)
    return (
      <View style={styles.section}>
        <Txt>{t(readError ? 'shoppingList.memory.readError' : 'shoppingList.memory.pending')}</Txt>
        {readError && (
          <Button variant="link" title={t('shoppingList.memory.retry')} onPress={reload} />
        )}
      </View>
    );
  return (
    <View style={styles.fill}>
      {action.isError && (
        <Txt tone="danger" accessibilityRole="alert">
          {t('shoppingList.memory.actionError')}
        </Txt>
      )}
      {action.data === 0 && <Txt accessibilityRole="alert">{t('shoppingList.memory.stale')}</Txt>}
      {memory.failed || !memory.ready ? (
        <View style={styles.row}>
          <View style={styles.fill}>
            <Txt>
              {t(memory.failed ? 'shoppingList.memory.error' : 'shoppingList.memory.unavailable')}
            </Txt>
          </View>
          <Button
            variant="link"
            title={t('shoppingList.memory.retry')}
            disabled={action.isPending}
            onPress={retry}
          />
        </View>
      ) : memory.pending ? (
        <Txt variant="label">{t('shoppingList.memory.pending')}</Txt>
      ) : null}
      {tab === 'history' ? (
        <History
          householdId={householdId}
          memory={memory}
          action={action}
          bottom={bottom}
          onAdded={onAdded}
        />
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: bottom }}>
          <RestockSuggestions
            memory={memory}
            householdId={householdId}
            action={action}
            onAdded={onAdded}
          />
        </ScrollView>
      )}
    </View>
  );
}

function History({
  householdId,
  memory,
  action,
  bottom,
  onAdded,
}: Pick<Props, 'householdId' | 'bottom' | 'onAdded'> & {
  memory: PurchaseMemory;
  action: PurchaseAction;
}) {
  const { t, i18n } = useTranslation();
  const members = useHouseholdMembers(householdId);
  const [expanded, setExpanded] = useState<string>();
  const [selection, setSelection] = useState<string[]>([]);
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeZone: 'UTC' });
  return (
    <FlashList
      data={memory.runs}
      keyExtractor={(item) => item.id}
      extraData={{ expanded, selection, members: members.data, busy: action.isPending }}
      contentContainerStyle={{ paddingBottom: bottom }}
      ListEmptyComponent={memory.ready ? <Txt>{t('shoppingList.memory.noHistory')}</Txt> : null}
      renderItem={({ item }) => {
        const open = expanded === item.id;
        const name = members.data?.find((m) => m.user_id === item.actor)?.display_name;
        const kind = item.state === 'active' ? 'reverse' : 'restore';
        const title = t(
          kind === 'reverse' ? 'shoppingList.memory.reverse' : 'shoppingList.memory.restore',
        );
        const chosen = item.positions.filter((p) => selection.includes(p.id));
        return (
          <View>
            <Press
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              style={styles.row}
              onPress={() => {
                setExpanded(open ? undefined : item.id);
                setSelection([]);
              }}>
              <View style={styles.fill}>
                <Txt variant="body" weight="700">
                  {date.format(new Date(item.day))}
                </Txt>
                <Txt variant="label">
                  {[name, t('shoppingList.itemCount', { count: item.positions.length })]
                    .filter(Boolean)
                    .join(' · ')}
                </Txt>
                <Txt variant="label" tone="secondary">
                  {item.pending
                    ? t('shoppingList.memory.waiting')
                    : t(`shoppingList.memory.${item.state}`)}
                </Txt>
              </View>
              <Txt variant="heading">{open ? '−' : '+'}</Txt>
            </Press>
            {open && (
              <View style={styles.section}>
                {item.positions.map((p) => {
                  const checked = selection.includes(p.id);
                  const size =
                    p.package_size && p.package_size_unit
                      ? ` × ${p.package_size} ${getShortUnitLabel(p.package_size_unit, t)}`
                      : ` ${getShortUnitLabel(p.unit, t)}`;
                  return (
                    <Press
                      key={p.id}
                      style={styles.row}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                      onPress={() =>
                        setSelection((prev) =>
                          checked ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                        )
                      }>
                      <Txt>{checked ? '☑' : '☐'}</Txt>
                      <View style={styles.fill}>
                        <Txt>{p.item_name}</Txt>
                      </View>
                      <Txt>
                        {p.quantity}
                        {size}
                      </Txt>
                    </Press>
                  );
                })}
                <Button
                  title={t('shoppingList.memory.repeat')}
                  disabled={!chosen.length || action.isPending}
                  onPress={() =>
                    action.mutate(
                      {
                        kind: 'repeat',
                        items: chosen.map((p) => ({
                          name: p.item_name,
                          quantity: p.quantity,
                          unit: p.unit,
                          product_id: p.product_id,
                          package_size: p.package_size,
                          package_size_unit: p.package_size_unit,
                        })),
                      },
                      { onSuccess: onAdded },
                    )
                  }
                />
                {item.inventoryConflict && (
                  <Txt accessibilityRole="alert">{t('shoppingList.memory.inventoryConflict')}</Txt>
                )}
                {item.competingDeviceConfirmed && (
                  <Txt accessibilityRole="alert">
                    {t('shoppingList.memory.competingDeviceConfirmed')}
                  </Txt>
                )}
                {item.state !== 'unverified' && !item.pending && !item.inventoryConflict && (
                  <Button
                    variant="link"
                    disabled={action.isPending}
                    title={title}
                    onPress={() =>
                      Alert.alert(
                        title,
                        t(
                          kind === 'reverse'
                            ? 'shoppingList.memory.reverseBody'
                            : 'shoppingList.memory.restoreBody',
                        ),
                        [
                          { text: t('shoppingList.memory.dismiss'), style: 'cancel' },
                          {
                            text: title,
                            style: kind === 'reverse' ? 'destructive' : 'default',
                            onPress: () => action.mutate({ kind, runId: item.id }),
                          },
                        ],
                      )
                    }
                  />
                )}
              </View>
            )}
            <Divider />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  fill: { flex: 1, minWidth: 0 },
  section: { gap: theme.space.sm, paddingVertical: theme.space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    paddingVertical: theme.space.sm,
    minHeight: theme.controlSizes.touchTarget,
  },
}));
