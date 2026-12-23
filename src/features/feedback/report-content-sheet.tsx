import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Press, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { type CreateReportInput, type ReportReason, useCreateReportMutation } from './api';

export type ReportTarget = Omit<CreateReportInput, 'userId' | 'reason'> & { preview: string };

const REASONS = [
  'harassment',
  'hate',
  'sexual',
  'violence',
  'privacy',
  'other',
] as const satisfies readonly ReportReason[];

const styles = StyleSheet.create((theme) => ({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.scrim },
  sheet: {
    maxHeight: '90%',
    backgroundColor: theme.backgroundElement,
    borderTopLeftRadius: theme.radius.famLarge,
    borderTopRightRadius: theme.radius.famLarge,
    paddingHorizontal: theme.space.lg,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.border,
    alignSelf: 'center',
    marginTop: theme.space.sm,
    marginBottom: theme.space.lg,
  },
  content: { paddingBottom: theme.space.md },
  context: { marginTop: theme.space.xs, marginBottom: theme.space.md },
  preview: { marginBottom: theme.space.md },
  reason: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  radio: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: theme.accent,
    borderRadius: theme.radius.pill,
    marginRight: theme.space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    width: 10,
    height: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.accent,
  },
  actions: { gap: theme.space.xs, marginTop: theme.space.md },
}));

export function ReportContentSheet({
  target,
  onClose,
}: {
  target: ReportTarget | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const report = useCreateReportMutation();

  function close() {
    setReason(null);
    onClose();
  }

  async function submit() {
    if (!target || !reason || !session?.user.id || report.isPending) return;
    try {
      const ticket = await report.mutateAsync({
        kind: target.kind,
        targetId: target.targetId,
        householdId: target.householdId,
        subtargetId: target.subtargetId,
        reason,
        userId: session.user.id,
      });
      close();
      Alert.alert(
        t('feedback.report.successTitle'),
        t('feedback.report.successBody', { number: ticket.ticket_number }),
      );
    } catch (error) {
      Alert.alert(
        t('feedback.report.errorTitle'),
        error instanceof Error ? error.message : t('common.errors.generic'),
      );
    }
  }

  return (
    <Modal visible={target !== null} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.overlay}>
        <Press
          haptic="none"
          scaleTo={1}
          containerStyle={StyleSheet.absoluteFill}
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={t('feedback.report.cancel')}
          onPress={close}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={styles.content}>
            <Txt variant="title" weight="700" accessibilityRole="header">
              {t('feedback.report.title')}
            </Txt>
            {target ? (
              <>
                <Txt variant="caption" tone="secondary" style={styles.context}>
                  {t(`feedback.report.context.${target.kind}`)}
                </Txt>
                <Txt variant="body" numberOfLines={2} style={styles.preview}>
                  {target.preview.slice(0, 120)}
                </Txt>
              </>
            ) : null}
            {REASONS.map((value) => (
              <Press
                key={value}
                onPress={() => setReason(value)}
                accessibilityRole="radio"
                accessibilityLabel={t(`feedback.report.reason.${value}`)}
                accessibilityState={{ checked: reason === value }}
                style={styles.reason}>
                <View style={styles.radio}>
                  {reason === value ? <View style={styles.radioSelected} /> : null}
                </View>
                <Txt variant="body">{t(`feedback.report.reason.${value}`)}</Txt>
              </Press>
            ))}
            <View style={styles.actions}>
              <Button
                title={t('feedback.report.submit')}
                disabled={!reason || !session?.user.id || report.isPending}
                loading={report.isPending}
                onPress={() => void submit()}
                full
                flat
              />
              <Button
                title={t('feedback.report.cancel')}
                variant="ghost"
                onPress={close}
                full
                flat
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
