import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Divider, Press, SegmentedControl, TextField, Txt } from '@/constants/ui';
import { getShortUnitLabel } from '@/lib/units';
import type { PurchaseMemory } from '../domain-logik/purchase-memory';
import type { RestockNeed } from '../domain-logik/restock-needs';
import type { PurchaseAction } from './purchase-memory-panel';

type Props = {
  memory: PurchaseMemory;
  householdId: string;
  action: PurchaseAction;
  onAdded: () => void;
};
const idOf = (n: RestockNeed) => JSON.stringify([n.key, n.lastRunId]);

function displayAmount(quantity: number, unit: RestockNeed['unit']) {
  // Das Eingabefeld erlaubt drei Nachkommastellen. Bruchteile eines Milliliters bleiben in ml.
  if (unit === 'ml' && quantity >= 1000 && Number.isInteger(quantity)) {
    return { quantity: quantity / 1000, unit: 'l' };
  }
  return { quantity, unit };
}

export function RestockSuggestions({ memory, householdId, action, onAdded }: Props) {
  const { t, i18n } = useTranslation();
  const [details, setDetails] = useState<string>();
  const [manage, setManage] = useState(false);
  const [all, setAll] = useState(false);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [units, setUnits] = useState<Record<string, RestockNeed['unit']>>({});
  const formatter = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const date = (day: string) => formatter.format(new Date(day));
  const number = new Intl.NumberFormat(i18n.language, {
    useGrouping: false,
    maximumFractionDigits: 6,
  });
  const value = (n: RestockNeed) =>
    amounts[idOf(n)] ?? number.format(displayAmount(n.quantity, n.unit).quantity);
  const unit = (n: RestockNeed) => units[idOf(n)] ?? displayAmount(n.quantity, n.unit).unit;
  const valid = (n: RestockNeed) => {
    const text = value(n);
    const amount = Number(text.replace(',', '.'));
    return /^\d+(?:[.,]\d{1,3})?$/.test(text) && amount > 0 && amount < 10000000;
  };
  const eligible = memory.needs.filter((n) => n.kind !== 'useFirst');
  const chosen = eligible.filter((n) => selection?.includes(idOf(n)));
  const add = (rows: RestockNeed[]) => {
    action.mutate(
      {
        kind: 'add',
        items: rows.map((n) => ({
          key: n.key,
          lastRunId: n.lastRunId,
          name: n.name,
          product_id: n.product_id,
          quantity: Number(value(n).replace(',', '.')),
          unit: unit(n),
        })),
      },
      {
        onSuccess: (count) => {
          if (count > 0) onAdded();
        },
      },
    );
  };
  const decide = (n: RestockNeed, choice: 'hide' | 'ignore' | 1 | 3 | 7) => {
    const base = { householdId, groupKey: n.key, itemName: n.name };
    if (!memory.today) return;
    action.mutate({
      kind: 'feedback',
      input:
        choice === 'hide'
          ? {
              ...base,
              decision: 'hide',
              groupKey: n.product_id ? `product:${n.product_id}` : n.key,
            }
          : choice === 'ignore'
            ? { ...base, decision: 'ignore', cycleId: n.lastRunId }
            : {
                ...base,
                decision: 'later',
                cycleId: n.lastRunId,
                today: memory.today,
                days: choice,
              },
    });
  };
  const visible = all ? eligible : eligible.slice(0, 10);
  return (
    <View style={styles.section}>
      {memory.ready && !memory.needs.length && (
        <Txt>
          {t(memory.runs.length < 3 ? 'shoppingList.memory.collect' : 'shoppingList.memory.empty')}
        </Txt>
      )}
      {eligible.length > 0 && (
        <View style={styles.wrap}>
          {selection === null ? (
            <Button
              size="sm"
              variant="link"
              title={t('shoppingList.memory.choose')}
              onPress={() => setSelection([])}
            />
          ) : (
            <>
              <Button
                variant="link"
                size="sm"
                title={t('shoppingList.screen.selectAll')}
                onPress={() => {
                  setSelection(eligible.map(idOf));
                  setAll(true);
                }}
              />
              <Button
                variant="link"
                size="sm"
                title={t('shoppingList.memory.dismiss')}
                onPress={() => setSelection(null)}
              />
              <Button
                size="sm"
                title={t('shoppingList.memory.selected', { count: chosen.length })}
                disabled={!chosen.length || chosen.some((n) => !valid(n)) || action.isPending}
                onPress={() => add(chosen)}
              />
            </>
          )}
        </View>
      )}
      {(['usedUp', 'due', 'soon', 'useFirst'] as const).map((kind) => {
        const first = kind === 'useFirst';
        const group = (first ? memory.needs : visible).filter((n) => n.kind === kind);
        if (!group.length) return null;
        return (
          <View key={kind} style={styles.section}>
            {first && memory.count > 10 && <ShowAll all={all} toggle={() => setAll(!all)} />}
            <Txt variant="heading" weight="700">
              {t(`shoppingList.memory.${kind}`)}
            </Txt>
            {group.map((n) => {
              const id = idOf(n);
              const open = id === details;
              const checked = selection?.includes(id);
              const label = getShortUnitLabel(unit(n), t);
              const quantity = (v: number | null) => {
                if (v === null) return '?';
                const display = displayAmount(v, n.unit);
                return `${number.format(display.quantity)} ${getShortUnitLabel(display.unit, t)}`;
              };
              return (
                <View key={id} style={styles.section}>
                  <View style={styles.row}>
                    <Press
                      containerStyle={styles.grow}
                      style={styles.summary}
                      accessibilityRole="button"
                      accessibilityLabel={t('shoppingList.memory.details', { name: n.name })}
                      accessibilityState={{ expanded: open }}
                      onPress={() => setDetails(open ? undefined : id)}>
                      <Txt variant="body" weight="700">
                        {n.name}
                      </Txt>
                      {!first && (
                        <Txt variant="label" tone="secondary">
                          {t('shoppingList.memory.dateDue', { date: date(n.dueDay) })}
                        </Txt>
                      )}
                      {n.expiryDay && (
                        <Txt variant="label">
                          {t('shoppingList.memory.expiry', { date: date(n.expiryDay) })}
                        </Txt>
                      )}
                    </Press>
                    {!first && (
                      <>
                        <View style={styles.amount}>
                          <TextField
                            accessibilityLabel={t('shoppingList.memory.amount', { name: n.name })}
                            style={styles.amountInput}
                            keyboardType="decimal-pad"
                            selectTextOnFocus
                            value={value(n)}
                            onChangeText={(v) => setAmounts((prev) => ({ ...prev, [id]: v }))}
                          />
                        </View>
                        <Txt variant="label">{label}</Txt>
                        {selection === null ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            title="+"
                            accessibilityLabel={t('shoppingList.memory.add', { name: n.name })}
                            disabled={action.isPending || !valid(n)}
                            onPress={() => add([n])}
                          />
                        ) : (
                          <Press
                            style={styles.check}
                            accessibilityRole="checkbox"
                            accessibilityLabel={t('shoppingList.memory.select', { name: n.name })}
                            accessibilityState={{ checked }}
                            onPress={() =>
                              setSelection(
                                checked ? selection.filter((k) => k !== id) : [...selection, id],
                              )
                            }>
                            <Txt variant="heading">{checked ? '☑' : '☐'}</Txt>
                          </Press>
                        )}
                      </>
                    )}
                  </View>
                  {!first && !valid(n) && (
                    <Txt tone="danger">{t('shoppingList.memory.invalid')}</Txt>
                  )}
                  {!first && n.usualQuantity === null && (
                    <SegmentedControl
                      label={t('shoppingList.memory.unit', { name: n.name })}
                      size="compact"
                      selected={units[id] ?? n.unit}
                      options={(['piece', 'g', 'ml'] as const).map((unit) => ({
                        value: unit,
                        label: getShortUnitLabel(unit, t),
                      }))}
                      onSelect={(unit) => setUnits((prev) => ({ ...prev, [id]: unit }))}
                    />
                  )}
                  {!first && n.wasteWarning && <Txt>{t('shoppingList.memory.waste')}</Txt>}
                  {open && (
                    <>
                      <Txt>{t('shoppingList.memory.last', { date: date(n.lastDay) })}</Txt>
                      <Txt>{t('shoppingList.memory.interval', { count: n.intervalDays })}</Txt>
                      <Txt>
                        {t('shoppingList.memory.usual', { value: quantity(n.usualQuantity) })}
                      </Txt>
                      <Txt>{t('shoppingList.memory.stock', { value: quantity(n.stock) })}</Txt>
                      {first && (
                        <Txt>{t('shoppingList.memory.dateDue', { date: date(n.dueDay) })}</Txt>
                      )}
                      <Txt weight="700">{t('shoppingList.memory.later')}</Txt>
                      <View style={styles.wrap}>
                        {([1, 3, 7] as const).map((days) => (
                          <Button
                            key={days}
                            size="sm"
                            variant="secondary"
                            disabled={action.isPending}
                            title={t('shoppingList.memory.days', { count: days })}
                            onPress={() => decide(n, days)}
                          />
                        ))}
                      </View>
                      {(['ignore', 'hide'] as const).map((choice) => (
                        <Button
                          key={choice}
                          size="sm"
                          variant="link"
                          title={t(`shoppingList.memory.${choice}`)}
                          disabled={action.isPending}
                          onPress={() => decide(n, choice)}
                        />
                      ))}
                    </>
                  )}
                  <Divider />
                </View>
              );
            })}
          </View>
        );
      })}
      {memory.count > 10 && !memory.needs.some((n) => n.kind === 'useFirst') && (
        <ShowAll all={all} toggle={() => setAll(!all)} />
      )}
      {memory.active.length > 0 && (
        <Button
          variant="link"
          title={`${t('shoppingList.memory.manage')} (${memory.active.length})`}
          onPress={() => setManage(!manage)}
        />
      )}
      {manage &&
        (['later', 'ignore', 'hide'] as const).map((decision) => {
          const rows = memory.active.filter((row) => row.decision === decision);
          if (!rows.length) return null;
          return (
            <View key={decision} style={styles.section}>
              <Txt weight="700">
                {t(
                  decision === 'later'
                    ? 'shoppingList.memory.snoozed'
                    : decision === 'ignore'
                      ? 'shoppingList.memory.ignored'
                      : 'shoppingList.memory.hidden',
                )}
              </Txt>
              {rows.map((row) => (
                <View style={styles.wrap} key={row.groupKey}>
                  <Txt>
                    {row.itemName}
                    {row.untilDay
                      ? ` · ${t('shoppingList.memory.until', { date: date(row.untilDay) })}`
                      : ''}
                  </Txt>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={action.isPending}
                    title={t('shoppingList.memory.undo')}
                    onPress={() =>
                      action.mutate({
                        kind: 'feedback',
                        input: {
                          decision: 'clear',
                          householdId,
                          groupKey: row.groupKey,
                          itemName: row.itemName,
                        },
                      })
                    }
                  />
                </View>
              ))}
            </View>
          );
        })}
    </View>
  );
}

function ShowAll({ all, toggle }: { all: boolean; toggle: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="link"
      onPress={toggle}
      title={t(all ? 'shoppingList.memory.less' : 'shoppingList.memory.more')}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.space.sm, paddingVertical: theme.space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.xs, flexWrap: 'wrap' },
  grow: { flexGrow: 1, flexBasis: 120, minWidth: 0 },
  summary: { justifyContent: 'center', minHeight: theme.controlSizes.touchTarget },
  amount: { flexBasis: 92 },
  amountInput: { paddingHorizontal: theme.space.sm, textAlign: 'center' },
  check: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.controlSizes.touchTarget,
    minWidth: theme.controlSizes.touchTarget,
  },
}));
