import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native';

import { legalDocument, type LegalBlock, type LegalDocType, type LegalDocument } from '@/content/legal';
import { plainText } from '@/content/legalMarkdown';
import { usePreferences } from '@/context/PreferencesContext';
import { fetchLegalDocument } from '@/services/legalService';
import { elevation, fontSizes, fontWeights, lineHeights, radius, spacing } from '@/theme';
import { BottomSheet } from './BottomSheet';

interface LegalDocumentSheetProps {
  visible: boolean;
  type: LegalDocType;
  onClose: () => void;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** dd/mm/yyyy in Vietnam time; a bare yyyy-mm-dd is shown as-is to avoid a timezone shift. */
function formatLegalDate(value: string): string {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value;
  const vn = new Date(time + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
}

/** Renders `**bold**` spans inside a line of legal copy. */
function RichLine({ text, style, boldStyle }: { text: string; style: TextStyle | TextStyle[]; boldStyle: TextStyle }) {
  const parts = text.split('**');
  return (
    <Text style={style}>
      {parts.map((part, i) => (i % 2 === 1 ? <Text key={i} style={boldStyle}>{part}</Text> : part))}
    </Text>
  );
}

export function LegalDocumentSheet({ visible, type: initialType, onClose }: LegalDocumentSheetProps) {
  const { t, i18n } = useTranslation();
  const { themeColors } = usePreferences();
  const [activeType, setActiveType] = useState<LegalDocType>(initialType);
  const [searchQuery, setSearchQuery] = useState('');
  const [doc, setDoc] = useState<LegalDocument>(() => legalDocument(activeType, i18n.language));

  useEffect(() => {
    setActiveType(initialType);
  }, [initialType]);

  useEffect(() => {
    setDoc(legalDocument(activeType, i18n.language));

    let isMounted = true;
    fetchLegalDocument(activeType, i18n.language).then((liveDoc) => {
      if (isMounted && liveDoc) setDoc(liveDoc);
    });

    return () => {
      isMounted = false;
    };
  }, [activeType, i18n.language]);

  const q = searchQuery.trim().toLowerCase();
  const matches = (text: string) => plainText(text).toLowerCase().includes(q);
  const filteredSections = doc.sections.filter(
    (section) => !q || matches(section.title) || section.blocks.some((block) => matches(block.text)),
  );

  const bold = { fontWeight: fontWeights.bold, color: themeColors.textStrong } as const;

  const renderBlock = (block: LegalBlock, idx: number) => {
    if (block.kind === 'paragraph') {
      return (
        <RichLine key={idx} text={block.text} style={[styles.bodyText, { color: themeColors.textBody }]} boldStyle={bold} />
      );
    }
    const sub = block.kind === 'subitem';
    return (
      <View key={idx} style={[styles.bulletRow, sub && styles.subRow]}>
        <View
          style={[
            sub ? styles.subDot : styles.bulletDot,
            { backgroundColor: sub ? themeColors.textMuted : themeColors.primary },
          ]}
        />
        <RichLine text={block.text} style={[styles.bodyText, styles.rowText, { color: themeColors.textBody }]} boldStyle={bold} />
      </View>
    );
  };

  const tab = (value: LegalDocType, icon: keyof typeof Ionicons.glyphMap, label: string) => {
    const active = activeType === value;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => {
          setActiveType(value);
          setSearchQuery('');
        }}
        style={[styles.tabBtn, active && [styles.activeTab, { backgroundColor: themeColors.surface }]]}
      >
        <Ionicons name={icon} size={16} color={active ? themeColors.primary : themeColors.textMuted} />
        <Text
          style={[
            styles.tabText,
            { color: active ? themeColors.textStrong : themeColors.textMuted },
            active && styles.activeTabText,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: themeColors.surfaceAlt }]}>
        {tab('terms', 'document-text-outline', t('common.terms'))}
        {tab('privacy', 'lock-closed-outline', t('common.privacy'))}
      </View>

      <View style={[styles.searchBar, { backgroundColor: themeColors.surfaceAlt, borderColor: themeColors.border }]}>
        <Ionicons name="search-outline" size={16} color={themeColors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('legalSheet.searchPlaceholder')}
          accessibilityLabel={t('legalSheet.searchPlaceholder')}
          placeholderTextColor={themeColors.textMuted}
          style={[styles.searchInput, { color: themeColors.textStrong }]}
        />
        {Boolean(searchQuery) && (
          <Pressable accessibilityRole="button" accessibilityLabel={t('legalSheet.clearSearch')} hitSlop={12} onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={themeColors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.docTitle, { color: themeColors.textStrong }]}>{doc.title}</Text>
          <Text style={[styles.meta, { color: themeColors.textMuted }]}>
            {t('legalSheet.meta', { version: doc.version, date: formatLegalDate(doc.updatedAt) })}
          </Text>
        </View>

        {!q && doc.notice && (
          <View style={[styles.notice, { backgroundColor: themeColors.primarySoft }]}>
            <Ionicons name="information-circle-outline" size={18} color={themeColors.primaryDark} style={styles.noticeIcon} />
            <RichLine
              text={doc.notice}
              style={[styles.bodyText, styles.rowText, { color: themeColors.textBody }]}
              boldStyle={{ fontWeight: fontWeights.bold, color: themeColors.primaryDark }}
            />
          </View>
        )}

        {!q &&
          doc.intro.map((paragraph, idx) => (
            <RichLine key={idx} text={paragraph} style={[styles.bodyText, { color: themeColors.textBody }]} boldStyle={bold} />
          ))}

        {filteredSections.length === 0 ? (
          <View style={[styles.sectionCard, { backgroundColor: themeColors.surfaceAlt, alignItems: 'center' }]}>
            <Text style={[styles.bodyText, { color: themeColors.textMuted, textAlign: 'center' }]}>
              {t('legalSheet.noResults', { query: searchQuery })}
            </Text>
          </View>
        ) : (
          filteredSections.map((section) => (
            <View
              key={section.title}
              style={[
                styles.sectionCard,
                { backgroundColor: section.highlight ? themeColors.primarySoft : themeColors.surfaceAlt },
              ]}
            >
              <Text accessibilityRole="header" style={[styles.sectionTitle, { color: themeColors.textStrong }]}>
                {section.title}
              </Text>
              <View style={styles.sectionBody}>{section.blocks.map(renderBlock)}</View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable accessibilityRole="button" onPress={onClose} style={[styles.confirmBtn, { backgroundColor: themeColors.primary }]}>
          <Text style={[styles.confirmBtnText, { color: themeColors.textInverse }]}>{t('legalSheet.close')}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  tabBtn: {
    minHeight: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  activeTab: {
    ...elevation.card,
  },
  tabText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.medium,
  },
  activeTabText: {
    fontWeight: fontWeights.bold,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSizes.body,
    paddingVertical: 0,
  },
  scroll: {
    flexShrink: 1,
    minHeight: 0,
    maxHeight: 460,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  header: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  docTitle: {
    fontSize: fontSizes.heading,
    lineHeight: lineHeights.heading,
    fontWeight: fontWeights.bold,
  },
  meta: {
    fontSize: fontSizes.caption,
    lineHeight: lineHeights.caption,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  noticeIcon: {
    marginTop: 1,
  },
  sectionCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSizes.body,
    lineHeight: lineHeights.body,
    fontWeight: fontWeights.bold,
  },
  sectionBody: {
    gap: spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  subRow: {
    paddingLeft: spacing.md,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    marginTop: 8,
  },
  subDot: {
    width: 4,
    height: 4,
    borderRadius: radius.full,
    marginTop: 9,
  },
  bodyText: {
    fontSize: fontSizes.body,
    lineHeight: lineHeights.body,
  },
  rowText: {
    flex: 1,
  },
  footer: {
    paddingTop: spacing.sm,
  },
  confirmBtn: {
    minHeight: 48,
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    textAlign: 'center',
    fontSize: fontSizes.body,
    fontWeight: fontWeights.bold,
  },
});
