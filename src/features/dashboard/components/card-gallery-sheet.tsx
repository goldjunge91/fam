import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { borderWidth, radius, space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Press, Txt } from '@/constants/ui';
import { type CardSize, getCards } from '@/features/dashboard/registry';
import { useCardSizes } from '@/features/dashboard/use-card-sizes';

type CardGallerySheetProps = {
  visible: boolean;
  onClose: () => void;
};

type DashboardCardMetadataKey =
  | 'streak'
  | 'calories'
  | 'mealPlanner'
  | 'inventory'
  | 'shoppingList'
  | 'chefKoch';

const CARD_METADATA: Record<string, { key: DashboardCardMetadataKey; icon: string }> = {
  streak: {
    key: 'streak',
    icon: '🔥',
  },
  calories: {
    key: 'calories',
    icon: '🍎',
  },
  mealPlanner: {
    key: 'mealPlanner',
    icon: '🗓️',
  },
  inventory: {
    key: 'inventory',
    icon: '🧊',
  },
  shoppingList: {
    key: 'shoppingList',
    icon: '🛒',
  },
  chefKoch: {
    key: 'chefKoch',
    icon: '🍳',
  },
};

/**
 * iOS-Style Widget-/Card-Galerie Sheet.
 * Erlaubt das Hinzufuegen/Entfernen von Karten und die Groessenauswahl.
 */
export function CardGallerySheet({ visible, onClose }: CardGallerySheetProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { getSize, setSize, showCard, hideCard, isCardHidden } = useCardSizes();
  const allCards = getCards();

  function handleSelectSize(cardId: string, size: CardSize) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSize(cardId, size);
  }

  function handleToggleCard(cardId: string, isHidden: boolean) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isHidden) {
      showCard(cardId);
    } else {
      hideCard(cardId);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Press
          haptic="none"
          scaleTo={1}
          containerStyle={StyleSheet.absoluteFill}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.gallery.close')}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: Math.max(insets.bottom, space.xl),
            },
          ]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <AccessibleHeading label={t('dashboard.gallery.title')} />
              <Txt variant="body" tone="secondary">
                {t('dashboard.gallery.description')}
              </Txt>
            </View>
            <Press
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.gallery.done')}
              style={[styles.doneBtn, { backgroundColor: colors.accent }]}>
              <Txt variant="label" tone="onAccent" weight="600">
                {t('dashboard.gallery.done')}
              </Txt>
            </Press>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}>
            {allCards.map((card) => {
              const metadata = CARD_METADATA[card.id];
              const meta = metadata
                ? {
                    title: t(`dashboard.gallery.cards.${metadata.key}.title`),
                    desc: t(`dashboard.gallery.cards.${metadata.key}.description`),
                    icon: metadata.icon,
                  }
                : {
                    title: card.id,
                    desc: t('dashboard.gallery.fallbackDescription'),
                    icon: '📦',
                  };
              const currentSize = getSize(card);
              const isHidden = isCardHidden(card.id);

              return (
                <View
                  key={card.id}
                  style={[
                    styles.cardRow,
                    {
                      backgroundColor: colors.backgroundElement,
                      borderColor: isHidden ? colors.border : withAlpha(colors.accent, 0.3),
                      opacity: isHidden ? 0.85 : 1,
                    },
                  ]}>
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.cardInfo}>
                      <Txt variant="body" weight="700">
                        {meta.icon} {meta.title}
                      </Txt>
                      <Txt variant="body" tone="secondary">
                        {meta.desc}
                      </Txt>
                    </View>

                    <Press
                      onPress={() => handleToggleCard(card.id, isHidden)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isHidden
                          ? t('dashboard.gallery.addAccessibility', { title: meta.title })
                          : t('dashboard.gallery.removeAccessibility', { title: meta.title })
                      }
                      style={[
                        styles.toggleBtn,
                        isHidden
                          ? { backgroundColor: colors.accent }
                          : { backgroundColor: withAlpha(colors.danger, 0.15) },
                      ]}>
                      <Txt variant="label" tone={isHidden ? 'onAccent' : 'danger'} weight="600">
                        {isHidden ? t('dashboard.gallery.add') : t('dashboard.gallery.remove')}
                      </Txt>
                    </Press>
                  </View>

                  {/* Größen-Auswahl nur sichtbar wenn Karte aktiv ist */}
                  {!isHidden ? (
                    <View style={styles.sizeSegmentWrap}>
                      <Press
                        onPress={() => handleSelectSize(card.id, 'small')}
                        containerStyle={{ flex: 1 }}
                        style={[
                          styles.sizeBtn,
                          currentSize === 'small'
                            ? [styles.sizeBtnActive, { backgroundColor: colors.accent }]
                            : [styles.sizeBtnInactive, { backgroundColor: colors.backgroundSoft }],
                        ]}>
                        <Txt
                          variant="label"
                          tone={currentSize === 'small' ? 'onAccent' : 'primary'}
                          weight="600">
                          {t('dashboard.gallery.small')}
                        </Txt>
                      </Press>
                      <Press
                        onPress={() => handleSelectSize(card.id, 'large')}
                        containerStyle={{ flex: 1 }}
                        style={[
                          styles.sizeBtn,
                          currentSize === 'large'
                            ? [styles.sizeBtnActive, { backgroundColor: colors.accent }]
                            : [styles.sizeBtnInactive, { backgroundColor: colors.backgroundSoft }],
                        ]}>
                        <Txt
                          variant="label"
                          tone={currentSize === 'large' ? 'onAccent' : 'primary'}
                          weight="600">
                          {t('dashboard.gallery.large')}
                        </Txt>
                      </Press>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.famLarge,
    borderTopRightRadius: radius.famLarge,
    maxHeight: '75%',
    paddingTop: space.md,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: space.xs,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.s,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  headerTextWrap: {
    flex: 1,
    gap: space.xs,
  },
  doneBtn: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
  },
  listContent: {
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    gap: space.md,
  },
  cardRow: {
    borderRadius: radius.md,
    borderWidth: borderWidth.base,
    padding: space.lg,
    gap: space.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  cardInfo: {
    flex: 1,
    gap: space.xs,
  },
  toggleBtn: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeSegmentWrap: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: space.xs,
  },
  sizeBtn: {
    flex: 1,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBtnActive: {},
  sizeBtnInactive: {},
});
