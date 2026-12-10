import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    width: 1,
    height: 1,
  },
});

/** Erhält den Seitennamen für Assistenzfunktionen ohne sichtbare Überschrift. */
export function AccessibleHeading({
  label,
  hint,
  testID,
}: {
  label: string;
  hint?: string;
  testID?: string;
}) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
      accessibilityHint={hint}
      testID={testID}
      style={styles.root}
    />
  );
}
