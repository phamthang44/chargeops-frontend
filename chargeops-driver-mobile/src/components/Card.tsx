import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePreferences } from '@/context/PreferencesContext';
import { elevation, radius, spacing } from '@/theme';

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Rounded surface container: tonal surface + soft elevation, no hairline frame. */
export function Card({ children, style }: CardProps) {
  const { themeColors } = usePreferences();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: themeColors.surface },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...elevation.card,
  },
});
