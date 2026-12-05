import { BottomSheet, Host, RNHostView } from '@expo/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTheme } from '@/components/theme/ThemeProvider';
import { Button, Txt } from '@/constants/ui';
import { useSheetShadowStyle } from '@/hooks/use-sheet-shadow-style';
import {
  ModalComparisonHostedContent,
  type ModalComparisonMode,
  ModalComparisonScrollContent,
} from './showcase-modal-content';
import { SwiftUIBottomSheetDemo } from './showcase-modal-swift-ui';
import { ContractIntro, Subsection } from './showcase-shared';

export type ModalCategory = 'modal-comparison';

export function ModalsShowcase() {
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.modalComparison.title')}
        contract={t('settings.developer.designSystem.modalComparison.intro')}
        source={t('settings.developer.designSystem.modalComparison.source')}
      />
      <Subsection title={t('settings.developer.designSystem.modalComparison.flowsTitle')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.modalComparison.universalLabel')}
            </Txt>
            <UniversalBottomSheetDemo />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.modalComparison.swiftUiLabel')}
            </Txt>
            <SwiftUIBottomSheetDemo />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.modalComparison.customLabel')}
            </Txt>
            <CustomBottomSheetDemo />
          </View>
        </View>
      </Subsection>
    </View>
  );
}

function UniversalBottomSheetDemo() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [mode, setMode] = useState<ModalComparisonMode | null>(null);
  const dismiss = () => setMode(null);

  return (
    <View style={styles.example}>
      <View style={styles.actionRow}>
        <Button
          title={t('settings.developer.designSystem.modalComparison.openVoiceFlow')}
          variant="secondary"
          size="sm"
          icon="mic"
          onPress={() => setMode('input')}
        />
        <Button
          title={t('settings.developer.designSystem.modalComparison.openModal')}
          variant="secondary"
          size="sm"
          onPress={() => setMode('preview')}
        />
      </View>
      <Host style={styles.nativeHost} seedColor={colors.accent} pointerEvents="box-none">
        <BottomSheet
          isPresented={mode !== null}
          onDismiss={dismiss}
          showDragIndicator
          snapPoints={['half', 'full']}
          contentPadding={0}
          containerColor={colors.backgroundElement}
          scrimColor={colors.scrim}
          testID="design-system-universal-bottom-sheet">
          {mode ? (
            <RNHostView>
              <ModalComparisonHostedContent
                mode={mode}
                onDismiss={dismiss}
                onOpenPreview={() => setMode('preview')}
              />
            </RNHostView>
          ) : null}
        </BottomSheet>
      </Host>
    </View>
  );
}

function CustomBottomSheetDemo() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const shadowStyle = useSheetShadowStyle();
  const [mode, setMode] = useState<ModalComparisonMode | null>(null);
  const dismiss = () => setMode(null);

  return (
    <View style={styles.example}>
      <View style={styles.actionRow}>
        <Button
          title={t('settings.developer.designSystem.modalComparison.openVoiceFlow')}
          variant="secondary"
          size="sm"
          icon="mic"
          onPress={() => setMode('input')}
        />
        <Button
          title={t('settings.developer.designSystem.modalComparison.openModal')}
          variant="secondary"
          size="sm"
          onPress={() => setMode('preview')}
        />
      </View>
      <Modal visible={mode !== null} transparent animationType="slide" onRequestClose={dismiss}>
        <View style={styles.customBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLabel={t(
              'settings.developer.designSystem.modalComparison.closeCustomModal',
            )}
          />
          <View
            style={[
              styles.customSheet,
              shadowStyle,
              { backgroundColor: colors.backgroundElement },
            ]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            {mode ? (
              <ModalComparisonScrollContent
                mode={mode}
                onDismiss={dismiss}
                onOpenPreview={() => setMode('preview')}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.space.xxl,
  },
  comparisonGroup: {
    gap: theme.space.xl,
  },
  comparisonExample: {
    gap: theme.space.sm,
  },
  example: {
    alignItems: 'flex-start',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
  },
  nativeHost: {
    width: '100%',
  },
  customBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: theme.space.lg,
    backgroundColor: theme.scrim,
  },
  customSheet: {
    height: '80%',
    minHeight: theme.space.xxxl * 6,
    maxHeight: '90%',
    overflow: 'hidden',
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: theme.space.xxxl,
    height: theme.space.xs,
    marginTop: theme.space.sm,
    borderRadius: theme.radius.pill,
  },
}));
