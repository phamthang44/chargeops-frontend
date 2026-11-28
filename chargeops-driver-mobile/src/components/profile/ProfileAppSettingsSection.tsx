import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { usePreferences } from '@/context/PreferencesContext';
import { fontSizes, fontWeights, radius, spacing } from '@/theme';

interface ProfileAppSettingsSectionProps {
  language: string;
  onPressNotifications: () => void;
  onPressLanguage: () => void;
  onPressAppearance: () => void;
  onPressQuickGuide?: () => void;
  onPressHelpCenter: () => void;
}

/** Circular trailing chevron ("island" button-in-button). */
function ChevronIsland({ bg, border, color }: { bg: string; border: string; color: string }) {
  return (
    <View style={[styles.chevronIsland, { backgroundColor: bg, borderColor: border }]}>
      <Ionicons name="chevron-forward" size={13} color={color} />
    </View>
  );
}

export function ProfileAppSettingsSection({
  language,
  onPressNotifications,
  onPressLanguage,
  onPressAppearance,
  onPressQuickGuide,
  onPressHelpCenter,
}: ProfileAppSettingsSectionProps) {
  const { t } = useTranslation();
  const { themeColors, isDark } = usePreferences();

  return (
    <Card style={[styles.sectionCard, { backgroundColor: themeColors.surface }]}>
      <View style={styles.sectionHeader}>
        <Ionicons name="settings-outline" size={20} color={themeColors.textBody} />
        <Text style={[styles.sectionTitle, { color: themeColors.textStrong }]}>
          {t('profile.appSettings.sectionTitle')}
        </Text>
      </View>

      {/* List Item: Driver Quick Guide */}
      <Pressable
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: `${themeColors.primary}0A` }]}
        onPress={onPressQuickGuide ?? onPressHelpCenter}
      >
        <View style={[styles.menuIconTile, { backgroundColor: themeColors.surfaceAlt }]}>
          <Ionicons name="book-outline" size={20} color={themeColors.textBody} />
        </View>
        <View style={styles.menuTextContent}>
          <View style={styles.menuTitleRow}>
            <Text style={[styles.menuTitle, { color: themeColors.textStrong }]}>
              {t('profile.appSettings.quickGuide')}
            </Text>
            <View style={[styles.guidePill, { backgroundColor: themeColors.primarySoft }]}>
              <Text style={[styles.guidePillText, { color: themeColors.primaryDark }]}>
                {t('common.new', 'MỚI')}
              </Text>
            </View>
          </View>
          <Text style={[styles.menuSub, { color: themeColors.textMuted }]}>
            {t('profile.appSettings.quickGuideSub')}
          </Text>
        </View>
        <ChevronIsland border={themeColors.border} bg={themeColors.surfaceAlt} color={themeColors.textMuted} />
      </Pressable>

      <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

      {/* List Item: Notifications */}
      <Pressable
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: `${themeColors.primary}0A` }]}
        onPress={onPressNotifications}
      >
        <View style={[styles.menuIconTile, { backgroundColor: themeColors.surfaceAlt }]}>
          <Ionicons name="notifications-outline" size={20} color={themeColors.textBody} />
        </View>
        <View style={styles.menuTextContent}>
          <Text style={[styles.menuTitle, { color: themeColors.textStrong }]}>
            {t('profile.appSettings.notifications')}
          </Text>
          <Text style={[styles.menuSub, { color: themeColors.textMuted }]}>
            {t('profile.appSettings.notificationsSub')}
          </Text>
        </View>
        <ChevronIsland border={themeColors.border} bg={themeColors.surfaceAlt} color={themeColors.textMuted} />
      </Pressable>

      <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

      {/* List Item: Language */}
      <Pressable
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: `${themeColors.primary}0A` }]}
        onPress={onPressLanguage}
      >
        <View style={[styles.menuIconTile, { backgroundColor: themeColors.surfaceAlt }]}>
          <Ionicons name="language-outline" size={20} color={themeColors.textBody} />
        </View>
        <View style={styles.menuTextContent}>
          <Text style={[styles.menuTitle, { color: themeColors.textStrong }]}>
            {t('profile.appSettings.language')}
          </Text>
          <Text style={[styles.menuSub, { color: themeColors.textMuted }]}>
            {language === 'en' ? 'English' : 'Tiếng Việt'}
          </Text>
        </View>
        <ChevronIsland border={themeColors.border} bg={themeColors.surfaceAlt} color={themeColors.textMuted} />
      </Pressable>

      <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

      {/* Appearance */}
      <Pressable
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: `${themeColors.primary}0A` }]}
        onPress={onPressAppearance}
      >
        <View style={[styles.menuIconTile, { backgroundColor: themeColors.surfaceAlt }]}>
          <Ionicons name="contrast-outline" size={20} color={themeColors.textBody} />
        </View>
        <View style={styles.menuTextContent}>
          <Text style={[styles.menuTitle, { color: themeColors.textStrong }]}>
            {t('profile.appSettings.appearance')}
          </Text>
          <Text style={[styles.menuSub, { color: themeColors.textMuted }]}>
            {t('profile.appSettings.appearanceSub')}
          </Text>
        </View>
        <ChevronIsland border={themeColors.border} bg={themeColors.surfaceAlt} color={themeColors.textMuted} />
      </Pressable>

      <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

      {/* List Item: Help Center */}
      <Pressable
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: `${themeColors.primary}0A` }]}
        onPress={onPressHelpCenter}
      >
        <View style={[styles.menuIconTile, { backgroundColor: themeColors.surfaceAlt }]}>
          <Ionicons name="help-buoy-outline" size={20} color={themeColors.textBody} />
        </View>
        <View style={styles.menuTextContent}>
          <Text style={[styles.menuTitle, { color: themeColors.textStrong }]}>
            {t('profile.appSettings.helpCenter')}
          </Text>
          <Text style={[styles.menuSub, { color: themeColors.textMuted }]}>
            {t('profile.appSettings.helpCenterSub')}
          </Text>
        </View>
        <ChevronIsland border={themeColors.border} bg={themeColors.surfaceAlt} color={themeColors.textMuted} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    padding: 0,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSizes.heading,
    fontWeight: fontWeights.semibold,
  },
  // Inset under the text column (past the 40px icon tile) so rows read as one list,
  // not a stack of boxed cells.
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.lg + 40 + spacing.md,
    marginRight: spacing.lg,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  menuIconTile: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextContent: {
    flex: 1,
    gap: 2,
  },
  menuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  menuTitle: {
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
  },
  guidePill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.full,
  },
  guidePillText: {
    fontSize: 9.5,
    fontWeight: fontWeights.bold,
    letterSpacing: 0,
  },
  menuSub: {
    fontSize: fontSizes.caption,
  },
  chevronIsland: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
