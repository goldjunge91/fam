import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Modal, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, CloseButton, Press, Txt } from '@/constants/ui';
import { useActiveHousehold } from '@/features/household/active-household-provider';

const styles = StyleSheet.create((theme) => ({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.space.xxl,
    backgroundColor: theme.scrim,
  },
  sheet: {
    gap: theme.space.lg,
    padding: theme.space.xxl,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  householdList: {
    gap: theme.space.xs,
  },
  householdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: theme.space.sm,
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
    borderRadius: theme.radius.md,
    backgroundColor: 'transparent',
  },
  householdRowSelected: {
    backgroundColor: theme.backgroundElement,
  },
  flex: {
    flex: 1,
  },
  actions: {
    gap: theme.space.sm,
    marginTop: theme.space.sm,
  },
}));

interface HouseholdSwitcherModalProps {
  visible: boolean;
  selectedHouseholdId?: string;
  onSelectHousehold?: (householdId: string) => void;
  onClose: () => void;
}

export function HouseholdSwitcherModal({
  visible,
  selectedHouseholdId: propSelectedId,
  onSelectHousehold,
  onClose,
}: HouseholdSwitcherModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { activeHouseholdId, households, setActiveHouseholdId } = useActiveHousehold();

  const currentSelectedId = propSelectedId ?? activeHouseholdId;

  const handleSelect = async (id: string) => {
    await setActiveHouseholdId(id);
    queryClient.invalidateQueries();
    if (onSelectHousehold) {
      onSelectHousehold(id);
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <AccessibleHeading label={t('household.switcher.title')} />
            <CloseButton
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel={t('household.switcher.close')}
            />
          </View>

          <View
            style={styles.householdList}
            accessibilityRole="radiogroup"
            accessibilityLabel={t('household.switcher.list')}>
            {households.map((hh) => {
              const isSelected = hh.id === currentSelectedId;
              return (
                <Press
                  key={hh.id}
                  haptic="selection"
                  onPress={() => handleSelect(hh.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={hh.name}
                  accessibilityState={{ selected: isSelected }}
                  style={[styles.householdRow, isSelected && styles.householdRowSelected]}>
                  <View style={styles.flex}>
                    <Txt variant="body" weight={isSelected ? '700' : '400'}>
                      🏠 {hh.name}
                    </Txt>
                  </View>
                  {isSelected && (
                    <Txt variant="body" tone="success" weight="700">
                      ✓ {t('household.switcher.active')}
                    </Txt>
                  )}
                </Press>
              );
            })}
          </View>

          <View style={styles.actions}>
            <Button
              title={t('household.switcher.create')}
              onPress={() => {
                onClose();
                router.push('/household/create');
              }}
            />
            <Button
              title={t('household.switcher.join')}
              variant="secondary"
              onPress={() => {
                onClose();
                router.push('/household/join');
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
