import { Switch, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { space } from '@/components/theme';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Txt } from '@/constants/ui';

/**
 * Hub-Variante (Mock C): 40px-Kopf, Haarlinien-Strip, dichte Zeilen,
 * Border-Pills und duenne Fortschrittsbalken. Kein zusaetzliches Chrome —
 * Farben kommen ausschliesslich aus den Theme-Ownern.
 */

const styles = StyleSheet.create((theme) => ({
  header: {
    paddingHorizontal: space.sm,
    paddingTop: space.md,
    paddingBottom: space.xs,
  },
  headerSub: {
    marginTop: space.xs,
  },
  strip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.border,
    marginTop: space.md,
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  stripCellBorder: {
    borderRightWidth: 1,
    borderColor: theme.border,
  },
  stripNumber: {
    fontVariant: ['tabular-nums'],
  },
  section: {
    marginTop: space.lg,
    marginBottom: space.xs,
    paddingHorizontal: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    borderBottomWidth: 1,
    borderColor: theme.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowValue: {
    fontVariant: ['tabular-nums'],
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
  },
  pillOk: {
    borderColor: theme.successText,
  },
  pillWarn: {
    borderColor: theme.warningText,
  },
  pillOff: {
    borderColor: theme.textSecondary,
  },
  barTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.backgroundSoft,
    marginHorizontal: space.sm,
    marginTop: space.xs,
    overflow: 'hidden',
  },
  barFill: {
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.accent,
  },
}));

export function HubHeader({ value, sub }: { value: string; sub?: string }) {
  return (
    <View style={styles.header}>
      <Txt variant="display" selectable>
        {value}
      </Txt>
      {sub ? (
        <Txt variant="caption" tone="secondary" style={styles.headerSub}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

export function HubStrip({ items }: { items: readonly { n: string | number; c: string }[] }) {
  return (
    <View style={styles.strip}>
      {items.map((item, index) => (
        <View
          key={item.c}
          style={[styles.stripCell, index < items.length - 1 && styles.stripCellBorder]}>
          <Txt variant="title" style={styles.stripNumber} selectable>
            {item.n}
          </Txt>
          <Txt variant="caption" tone="secondary">
            {item.c}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function HubSectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.section}>
      <Txt variant="caption" tone="secondary" weight="700">
        {title.toUpperCase()}
      </Txt>
    </View>
  );
}

export type HubPillTone = 'ok' | 'warn' | 'off';

export function HubPill({ label, tone }: { label: string; tone: HubPillTone }) {
  const { colors } = useTheme();
  const toneStyle =
    tone === 'ok' ? styles.pillOk : tone === 'warn' ? styles.pillWarn : styles.pillOff;
  const textColor =
    tone === 'ok'
      ? colors.successText
      : tone === 'warn'
        ? colors.warningText
        : colors.textSecondary;
  return (
    <View style={[styles.pill, toneStyle]}>
      <Txt variant="caption" style={{ color: textColor }}>
        {label}
      </Txt>
    </View>
  );
}

export function HubRow({
  label,
  value,
  pill,
  pillTone = 'off',
  right,
  last,
}: {
  label: string;
  value?: string | number;
  pill?: string;
  pillTone?: HubPillTone;
  right?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Txt variant="body" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      {right ?? null}
      {pill !== undefined ? <HubPill label={pill} tone={pillTone} /> : null}
      {value !== undefined ? (
        <Txt variant="body" style={styles.rowValue} selectable>
          {value}
        </Txt>
      ) : null}
    </View>
  );
}

export function HubSwitchRow({
  label,
  value,
  onValueChange,
  last,
}: {
  label: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Txt variant="body" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.backgroundSoft, true: colors.accent }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export function HubBar({ progress }: { progress: number }) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${clamped * 100}%` }]} />
    </View>
  );
}
