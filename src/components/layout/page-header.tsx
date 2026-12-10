import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { MIN_TOUCH_SIZE, space } from '@/components/theme/index';
import { AccessibleHeading } from '@/components/ui/accessible-heading';

type PageHeaderProps = {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
};

const styles = StyleSheet.create({
  header: {
    minHeight: 74,
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  side: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  spacer: {
    flex: 1,
  },
  trailing: {
    justifyContent: 'flex-end',
  },
});

/** Kompakter Header fuer die zentralen App-Bereiche aus dem fam-Designsystem. */
export function PageHeader({ title, subtitle, leading, trailing }: PageHeaderProps) {
  return (
    <View style={styles.header}>
      <AccessibleHeading label={title} hint={subtitle} />
      <View style={styles.side}>{leading}</View>
      <View style={styles.spacer} />
      <View style={[styles.side, styles.trailing]}>{trailing}</View>
    </View>
  );
}
