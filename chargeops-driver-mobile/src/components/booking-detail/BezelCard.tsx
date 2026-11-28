import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePreferences } from '@/context/PreferencesContext';
import { elevation, radius } from '@/theme';

export interface BezelCardProps {
  children: ReactNode;
  /** Accent hue: a faint tint on the surface (no ring). */
  tone: string;
  /** Inner core background. Defaults to the theme surface. */
  coreColor?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Booking-detail section surface.
 *
 * Previously a "double-bezel" (tinted outer tray + hairline ring + inner core). Two nested
 * frames per section, times seven sections, made the tablet split view read as a wall of
 * outlines. It is now ONE tonal surface with soft elevation; `tone` only tints the surface
 * by a few percent so status still colours the section without drawing another line.
 * Props are unchanged so every caller keeps working.
 */
export function BezelCard({
  children,
  tone,
  coreColor,
  style,
  contentStyle,
}: BezelCardProps) {
  const { themeColors } = usePreferences();

  return (
    <View style={[styles.surface, { backgroundColor: coreColor ?? themeColors.surface }, style]}>
      <View style={[styles.core, { backgroundColor: `${tone}05` }, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: radius.xl,
    ...elevation.card,
  },
  core: {
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
});
