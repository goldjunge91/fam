import { useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button, Divider, Press, Row, Txt, type TxtTone } from '@/constants/ui';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { BarcodeScannerModal } from '@/features/inventory/barcode-scanner-modal';
import { useProductBarcodeLookup } from '@/features/product-search/hooks/use-product-barcode-lookup';
import type { CatalogProduct } from '@/features/product-search/types';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { useSyncStatus } from '@/hooks/use-sync-status';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { metaOf } from '@/lib/db/entities';
import { getDatabase } from '@/lib/db/local-client';
import { deleteOutboxEntries, loadOutboxHistory, type OutboxHistoryEntry } from '@/lib/db/outbox';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import { fromInventoryQuantityUnits } from '@/lib/inventory-quantity';
import { debugError } from '@/lib/observability/debug-log';
import { sendTestNotification } from '@/lib/platform/notifications';
import {
  getActiveSyncEngineIntervalCount,
  getLastRealtimeStatus,
  getLastSyncInfo,
  getRealtimeDiagnostics,
  getRealtimeLatencySamples,
  getRealtimeLatencySampleVersion,
  syncRunHasErrors,
  triggerHouseholdSync,
} from '@/lib/sync/sync-runner';

type OutboxRow = {
  id: number;
  entity: string;
  entity_id: string;
  op: string;
  payload: string;
  created_at: number;
  attempts: number;
  last_error: string | null;
};

type LocationRow = {
  id: string;
  name: string;
  kind: string;
  household_id: string;
};

type ItemRow = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  location_id: string | null;
  household_id: string;
};

const styles = StyleSheet.create((theme) => ({
  debugRow: { paddingVertical: theme.space.xs },
  debugItem: { paddingVertical: theme.space.sm, gap: theme.space.xs },
  debugAction: { minHeight: 44, justifyContent: 'center' },
  actionStack: { marginTop: theme.space.lg, gap: theme.space.sm },
  copyActions: { marginTop: theme.space.xs },
  flex: { flex: 1 },
  payload: { marginTop: theme.space.xs, fontFamily: 'monospace' },
}));

type DebugRowProps = {
  label: string;
  tone?: TxtTone;
  children: ReactNode;
};

function DebugRow({ label, tone, children }: DebugRowProps) {
  return (
    <Row justify="space-between" gap={0} style={styles.debugRow}>
      <Txt variant="caption">{label}</Txt>
      <Txt variant="caption" weight="700" tone={tone}>
        {children}
      </Txt>
    </Row>
  );
}

function DebugItem({ children }: { children: ReactNode }) {
  return (
    <>
      <View style={styles.debugItem}>{children}</View>
      <Divider />
    </>
  );
}

/**
 * Spalte mit dem Anzeigenamen je Entity. Entitaeten ohne Namensspalte
 * bleiben absichtlich draussen — dort zeigt die Historie weiter die ID.
 */
const ENTITY_NAME_COLUMNS: Partial<Record<Entity, string>> = {
  storage_locations: 'name',
  stores: 'name',
  purchase_receipt_items: 'name',
  fridge_items: 'name',
  shopping_list_items: 'name',
  products: 'name',
  households: 'name',
  recipes: 'title',
  recipe_components: 'name',
  recipe_steps: 'text',
  meal_plans: 'name',
  meal_plan_entries: 'custom_title',
  medication_logs: 'medication_name',
};

const MAX_NAME_LENGTH = 60;

function truncateName(name: string): string {
  return name.length > MAX_NAME_LENGTH ? `${name.slice(0, MAX_NAME_LENGTH - 1)}…` : name;
}

/** Name aus dem Mutations-Payload, falls die Spiegeltabelle nichts liefert. */
function payloadName(payload: string): string | null {
  try {
    const parsed: unknown = JSON.parse(payload);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    const candidate = record.name ?? record.title ?? record.custom_title ?? record.medication_name;
    return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null;
  } catch {
    return null;
  }
}

/** Loest die Anzeigenamen der Outbox-Historie aus den lokalen Spiegeltabellen auf. */
async function loadEntityNames(
  db: SqlDatabase,
  entries: readonly OutboxHistoryEntry[],
): Promise<Map<string, string>> {
  const idsByEntity = new Map<Entity, Set<string>>();
  for (const entry of entries) {
    if (!ENTITY_NAME_COLUMNS[entry.entity]) continue;
    const ids = idsByEntity.get(entry.entity) ?? new Set<string>();
    ids.add(entry.entity_id);
    idsByEntity.set(entry.entity, ids);
  }

  const names = new Map<string, string>();
  for (const [entity, ids] of idsByEntity) {
    const column = ENTITY_NAME_COLUMNS[entity];
    const idList = [...ids];
    const placeholders = idList.map(() => '?').join(', ');
    const rows = await db.getAllAsync<{ id: string; name: string | null }>(
      `select id, ${column} as name from ${metaOf(entity).table} where id in (${placeholders})`,
      idList,
    );
    for (const row of rows) {
      if (row.name && row.name.trim().length > 0) {
        names.set(`${entity}:${row.id}`, row.name.trim());
      }
    }
  }
  return names;
}

/** Anzeigename des Historien-Eintrags; UUID bleibt nur der Fallback. */
function historyName(row: OutboxHistoryEntry, entityNames: Map<string, string>): string {
  const resolved = entityNames.get(`${row.entity}:${row.entity_id}`) ?? payloadName(row.payload);
  return resolved ? truncateName(resolved) : `ID: ${row.entity_id}`;
}

export function SyncDebugScreen() {
  const { t, i18n } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const queryClient = useQueryClient();
  const { activeHousehold } = useActiveHousehold();
  const currentHousehold = activeHousehold;
  const syncStatus = useSyncStatus(getDatabase);

  const [loading, setLoading] = useState(false);
  const [showScannerTest, setShowScannerTest] = useState(false);
  const [outboxRows, setOutboxRows] = useState<OutboxRow[]>([]);
  const [outboxHistoryRows, setOutboxHistoryRows] = useState<OutboxHistoryEntry[]>([]);
  const [entityNames, setEntityNames] = useState<Map<string, string>>(new Map());
  const [locationRows, setLocationRows] = useState<LocationRow[]>([]);
  const [itemRows, setItemRows] = useState<ItemRow[]>([]);
  // Polling aktualisiert den aus Modulzustand gelesenen Realtime-Status.
  const [, forceTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => forceTick((t) => t + 1), 2000);
    return () => clearInterval(interval);
  }, []);
  const lastSyncInfo = getLastSyncInfo();
  const realtimeStatus = getLastRealtimeStatus();
  const activeIntervalCount = getActiveSyncEngineIntervalCount();
  const realtimeDiagnostics = getRealtimeDiagnostics();
  const latencySamples = getRealtimeLatencySamples();
  const latencySampleVersion = getRealtimeLatencySampleVersion();
  // Nur bei neuen Latenz-Samples neu berechnen, nicht bei jedem Polling-Tick.
  // biome-ignore lint/correctness/useExhaustiveDependencies: latencySamples-Referenz aendert sich nie (in-place mutiert), latencySampleVersion ist das eigentliche Signal
  const averageLatencyMs = useMemo(() => {
    const numericSamples = latencySamples
      .map((s) => s.latencyMs)
      .filter((v): v is number => v !== null);
    if (numericSamples.length === 0) return null;
    return Math.round(numericSamples.reduce((sum, v, _i, arr) => sum + v / arr.length, 0));
  }, [latencySampleVersion]);

  async function handleTestNotification() {
    const result = await sendTestNotification();
    Alert.alert(
      result.success
        ? t('settings.developer.syncDebug.success')
        : t('settings.developer.syncDebug.notice'),
      result.message,
    );
  }

  function handleProductScanned(product: CatalogProduct) {
    Alert.alert(
      t('settings.developer.syncDebug.productFound'),
      t('settings.developer.syncDebug.productDetails', {
        name: product.name,
        brand: product.brand ?? '—',
        barcode: product.barcode,
        quantity: product.quantity,
        unit: product.unit,
      }),
    );
  }

  const barcodeLookup = useProductBarcodeLookup({ onFound: handleProductScanned });

  function closeScanner() {
    setShowScannerTest(false);
    barcodeLookup.reset();
  }

  const loadDebugData = useCallback(async () => {
    try {
      const db = await getDatabase();
      const outbox = await db.getAllAsync<OutboxRow>(
        'select * from outbox order by id desc limit 20',
      );
      const outboxHistory = await loadOutboxHistory(db, 20);
      const names = await loadEntityNames(db, outboxHistory);
      const locs = await db.getAllAsync<LocationRow>(
        'select id, name, kind, household_id from storage_locations limit 20',
      );
      const items = await db.getAllAsync<ItemRow>(
        'select id, name, quantity, unit, location_id, household_id from fridge_items limit 20',
      );

      setOutboxRows(outbox);
      setOutboxHistoryRows(outboxHistory);
      setEntityNames(names);
      setLocationRows(locs);
      setItemRows(
        items.map((item) => ({
          ...item,
          quantity: fromInventoryQuantityUnits(item.quantity),
        })),
      );
    } catch (err) {
      debugError('Fehler beim Laden der Debug-Daten:', err);
    }
  }, []);

  useEffect(() => {
    loadDebugData();
  }, [loadDebugData]);

  async function handleSyncNow() {
    if (!currentHousehold || loading) return;
    setLoading(true);
    trackAnalyticsEvent('sync.manual.started', { source: 'sync_debug' });
    try {
      const result = await triggerHouseholdSync([currentHousehold.id], true, queryClient);
      trackAnalyticsEvent(
        syncRunHasErrors(result) ? 'sync.manual.failed' : 'sync.manual.completed',
        { source: 'sync_debug' },
      );
      queryClient.invalidateQueries();
      await loadDebugData();
    } finally {
      setLoading(false);
    }
  }

  async function handleClearOutbox() {
    Alert.alert(
      t('settings.developer.syncDebug.clearOutboxTitle'),
      t('settings.developer.syncDebug.clearOutboxMessage'),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        {
          text: t('settings.developer.syncDebug.clear'),
          style: 'destructive',
          onPress: async () => {
            const db = await getDatabase();
            const rows = await db.getAllAsync<{ id: number }>('select id from outbox');
            await deleteOutboxEntries(
              db,
              rows.map((row) => row.id),
            );
            queryClient.invalidateQueries();
            await loadDebugData();
          },
        },
      ],
    );
  }

  const [copiedRowId, setCopiedRowId] = useState<number | null>(null);

  async function handleCopyOutbox(row: OutboxRow) {
    const textToCopy = row.last_error
      ? t('settings.developer.syncDebug.outboxWithError', {
          id: row.id,
          operation: row.op.toUpperCase(),
          entity: row.entity,
          entityId: row.entity_id,
          attempts: row.attempts,
          error: row.last_error,
          payload: row.payload,
        })
      : t('settings.developer.syncDebug.outbox', {
          id: row.id,
          operation: row.op.toUpperCase(),
          entity: row.entity,
          entityId: row.entity_id,
          attempts: row.attempts,
          payload: row.payload,
        });
    await Clipboard.setStringAsync(textToCopy);
    setCopiedRowId(row.id);
    setTimeout(() => setCopiedRowId(null), 2000);
  }

  function handleDeleteOutboxEntry(row: OutboxRow) {
    Alert.alert(
      t('settings.developer.syncDebug.deleteEntryTitle', { id: row.id }),
      t('settings.developer.syncDebug.deleteEntryMessage'),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        {
          text: t('common.actions.delete'),
          style: 'destructive',
          onPress: async () => {
            const db = await getDatabase();
            await deleteOutboxEntries(db, [row.id]);
            queryClient.invalidateQueries();
            await loadDebugData();
          },
        },
      ],
    );
  }

  const formattedLastSync = lastSyncInfo?.timestamp
    ? new Date(lastSyncInfo.timestamp).toLocaleTimeString(i18n.language)
    : t('settings.developer.syncDebug.notSyncedYet');

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.syncDebug.title')}
      back={{ label: t('settings.sync.title'), href: '/settings/sync' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.syncDebug.latestRun')}>
        <DebugRow label={t('settings.developer.syncDebug.time')}>{formattedLastSync}</DebugRow>
        {lastSyncInfo && (
          <>
            <DebugRow label={t('settings.developer.syncDebug.pushed')}>
              {t('settings.developer.syncDebug.entries', { count: lastSyncInfo.pushedCount })}
            </DebugRow>
            <DebugRow label={t('settings.developer.syncDebug.pulled')}>
              {t('settings.developer.syncDebug.rows', { count: lastSyncInfo.pulledCount })}
            </DebugRow>
          </>
        )}
        <DebugRow label={t('settings.developer.syncDebug.currentSyncStatus')}>
          {syncStatus.kind.toUpperCase()}
        </DebugRow>
        <DebugRow
          label={t('settings.developer.syncDebug.realtimeConnection')}
          tone={realtimeStatus === 'SUBSCRIBED' ? 'success' : 'danger'}>
          {realtimeStatus ?? t('settings.developer.syncDebug.neverConnected')}
        </DebugRow>
        <DebugRow
          label={t('settings.developer.syncDebug.activePollIntervals')}
          tone={activeIntervalCount > 1 ? 'danger' : 'success'}>
          {activeIntervalCount}
          {activeIntervalCount > 1 ? ` · ${t('settings.developer.syncDebug.shouldBeOne')}` : ''}
        </DebugRow>
        <DebugRow label={t('settings.developer.syncDebug.realtimeStatusChanges')}>
          {realtimeDiagnostics.statusChangeCount}
        </DebugRow>
        <DebugRow
          label={t('settings.developer.syncDebug.realtimeReconnects')}
          tone={realtimeDiagnostics.reconnectCount > 0 ? 'danger' : 'success'}>
          {realtimeDiagnostics.reconnectCount}
        </DebugRow>
        <View style={styles.actionStack}>
          <Button
            title={t('settings.developer.syncDebug.syncAndCheck')}
            onPress={handleSyncNow}
            loading={loading}
          />
        </View>
      </ContentCard>

      {/* Realtime-Latenzmessungen & Samples */}
      <ContentCard
        title={t('settings.developer.syncDebug.realtimeLatency', { count: latencySamples.length })}>
        {latencySamples.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.syncDebug.noLatencySamples')}
          </Txt>
        ) : (
          <>
            <DebugRow
              label={t('settings.developer.syncDebug.latestLatency')}
              tone={
                (latencySamples[latencySamples.length - 1].latencyMs ?? 0) > 2000
                  ? 'danger'
                  : 'success'
              }>
              {latencySamples[latencySamples.length - 1].latencyMs ?? '—'}{' '}
              {t('settings.developer.syncDebug.milliseconds')}
            </DebugRow>
            <DebugRow label={t('settings.developer.syncDebug.average')}>
              {averageLatencyMs === null
                ? '—'
                : `${averageLatencyMs} ${t('settings.developer.syncDebug.milliseconds')}`}
            </DebugRow>
            {latencySamples
              .slice()
              .reverse()
              .map((sample, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: Ringpuffer ohne stabile Id, Reihenfolge aendert sich nicht rueckwirkend
                <DebugItem key={i}>
                  <Txt variant="caption" tone="secondary">
                    {new Date(sample.timestamp).toLocaleTimeString(i18n.language)} ·{' '}
                    {sample.op.toUpperCase()} {sample.entity}: {sample.latencyMs ?? '—'}{' '}
                    {t('settings.developer.syncDebug.milliseconds')}
                  </Txt>
                </DebugItem>
              ))}
          </>
        )}
      </ContentCard>

      {/* Live-Tests für Push-Mitteilungen und Barcode-Scanner */}
      <ContentCard title={t('settings.developer.syncDebug.liveTest')}>
        <Txt variant="caption" tone="secondary">
          {t('settings.developer.syncDebug.liveTestDescription')}
        </Txt>

        <View style={styles.actionStack}>
          <Button
            title={t('settings.developer.syncDebug.sendTestNotification')}
            onPress={handleTestNotification}
          />
          <Button
            title={t('settings.developer.syncDebug.testBarcodeScanner')}
            variant="secondary"
            onPress={() => setShowScannerTest(true)}
          />
        </View>
      </ContentCard>

      {/* Aktiver Haushalt in der lokalen SQLite-DB */}
      <ContentCard title={t('settings.developer.syncDebug.currentHouseholdDb')}>
        <DebugRow label={t('settings.developer.syncDebug.householdName')}>
          {currentHousehold?.name ?? t('settings.developer.syncDebug.noHouseholdLoaded')}
        </DebugRow>
        <DebugRow label={t('settings.developer.syncDebug.householdId')} tone="secondary">
          {currentHousehold?.id ?? '—'}
        </DebugRow>
      </ContentCard>

      {/* Lokale Outbox-Warteschlange mit Mutations-Payloads und Fehlern */}
      <ContentCard
        title={t('settings.developer.syncDebug.localOutbox', { count: outboxRows.length })}>
        {outboxRows.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.syncDebug.outboxEmpty')}
          </Txt>
        ) : (
          outboxRows.map((row) => (
            <DebugItem key={row.id}>
              <Txt variant="caption" weight="700">
                #{row.id} {row.op.toUpperCase()} {row.entity}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.syncDebug.entryAttempts', {
                  id: row.entity_id,
                  count: row.attempts,
                })}
              </Txt>
              {row.last_error && (
                <Press
                  onPress={() => void handleCopyOutbox(row)}
                  accessibilityRole="button"
                  accessibilityLabel={t('settings.developer.syncDebug.copyError')}
                  style={styles.debugAction}>
                  <Txt variant="caption" tone="danger">
                    {t('settings.developer.syncDebug.errorValue', { error: row.last_error })}
                  </Txt>
                </Press>
              )}
              {/* Payload bleibt als kompakte, monospace Debug-Information lesbar. */}
              <Press
                onPress={() => void handleCopyOutbox(row)}
                accessibilityRole="button"
                accessibilityLabel={t('settings.developer.syncDebug.copyPayload')}
                style={styles.debugAction}>
                <Txt variant="caption" style={styles.payload}>
                  {t('settings.developer.syncDebug.payloadValue', { payload: row.payload })}
                </Txt>
              </Press>
              <Row style={styles.copyActions}>
                <View style={styles.flex}>
                  <Button
                    title={
                      copiedRowId === row.id
                        ? t('settings.developer.syncDebug.copied')
                        : t('settings.developer.syncDebug.copy')
                    }
                    variant="secondary"
                    onPress={() => handleCopyOutbox(row)}
                  />
                </View>
                <View style={styles.flex}>
                  <Button
                    title={t('settings.developer.syncDebug.deleteEntry')}
                    variant="secondary"
                    onPress={() => handleDeleteOutboxEntry(row)}
                  />
                </View>
              </Row>
            </DebugItem>
          ))
        )}

        {outboxRows.length > 0 && (
          <View style={styles.actionStack}>
            <Button
              title={t('settings.developer.syncDebug.clearOutboxEmergency')}
              variant="danger"
              onPress={handleClearOutbox}
            />
          </View>
        )}
      </ContentCard>

      <ContentCard
        title={t('settings.developer.syncDebug.outboxHistory', {
          count: outboxHistoryRows.length,
        })}>
        {outboxHistoryRows.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.syncDebug.noOutboxHistory')}
          </Txt>
        ) : (
          outboxHistoryRows.map((row) => {
            const statusLabel = {
              queued: t('settings.developer.syncDebug.statusQueued'),
              failed: t('settings.developer.syncDebug.statusFailed'),
              pushed: t('settings.developer.syncDebug.statusPushed'),
              discarded: t('settings.developer.syncDebug.statusDiscarded'),
            }[row.status];
            const statusTone: TxtTone =
              row.status === 'pushed'
                ? 'success'
                : row.status === 'failed'
                  ? 'danger'
                  : row.status === 'discarded'
                    ? 'warning'
                    : 'secondary';

            return (
              <DebugItem key={row.id}>
                <Row justify="space-between" gap={0}>
                  <Txt variant="caption" weight="700">
                    #{row.outbox_id} {row.op.toUpperCase()} {row.entity}
                  </Txt>
                  <Txt variant="caption" weight="700" tone={statusTone}>
                    {statusLabel}
                  </Txt>
                </Row>
                <Txt variant="caption" tone="secondary">
                  {new Date(row.created_at).toLocaleString(i18n.language)} ·{' '}
                  {historyName(row, entityNames)}
                </Txt>
                <Txt variant="caption" tone="secondary">
                  {t('settings.developer.syncDebug.attempts', { count: row.attempts })}
                  {row.completed_at
                    ? ` · ${t('settings.developer.syncDebug.completed')}: ${new Date(row.completed_at).toLocaleString(i18n.language)}`
                    : ''}
                </Txt>
                {row.last_error ? (
                  <Txt variant="caption" tone="danger">
                    {t('settings.developer.syncDebug.errorValue', { error: row.last_error })}
                  </Txt>
                ) : null}
              </DebugItem>
            );
          })
        )}
      </ContentCard>

      {/* Lokale Lagerorte aus SQLite */}
      <ContentCard
        title={t('settings.developer.syncDebug.localLocations', { count: locationRows.length })}>
        {locationRows.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.syncDebug.noLocalLocations')}
          </Txt>
        ) : (
          locationRows.map((loc) => (
            <DebugItem key={loc.id}>
              <Txt variant="caption" weight="700">
                {loc.name}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.syncDebug.locationDetails', { kind: loc.kind, id: loc.id })}
              </Txt>
            </DebugItem>
          ))
        )}
      </ContentCard>

      {/* Lokale Lebensmittel aus SQLite */}
      <ContentCard title={t('settings.developer.syncDebug.localItems', { count: itemRows.length })}>
        {itemRows.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.syncDebug.noLocalItems')}
          </Txt>
        ) : (
          itemRows.map((item) => (
            <DebugItem key={item.id}>
              <Txt variant="caption" weight="700">
                {item.name} ({item.quantity} {item.unit})
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.syncDebug.itemDetails', {
                  locationId: item.location_id ?? t('settings.developer.syncDebug.none'),
                  itemId: item.id,
                })}
              </Txt>
            </DebugItem>
          ))
        )}
      </ContentCard>

      {/* Barcode-Scanner Testmodal */}
      <BarcodeScannerModal
        visible={showScannerTest}
        onClose={closeScanner}
        onBarcodeDetected={barcodeLookup.lookup}
        looking={barcodeLookup.looking}
        errorMessage={barcodeLookup.errorMessage}
      />
    </Screen>
  );
}
