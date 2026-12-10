import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Card as FoundationCard } from '@/constants/ui';

type ContentCardProps = {
  children: ReactNode;
  title?: string;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Flaeche fuer zusammengehoerende Inhalte. Interaktion gehoert in den Inhalt. */
export function ContentCard({ children, title, footer, style }: ContentCardProps) {
  return (
    <FoundationCard style={[styles.content, style]}>
      {title ? <AccessibleHeading label={title} /> : null}
      {children}
      {footer}
    </FoundationCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.space.sm,
  },
}));
