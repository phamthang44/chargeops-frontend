import { Platform, type ViewStyle } from 'react-native';

/**
 * Surface elevation tokens.
 *
 * Cards separate from the page by tone (surface on background) plus one soft, tinted
 * shadow - not by a 1px hairline. Hairlines are reserved for real structure (input
 * fields, selected states). Shadow tint matches textStrong of the balanced palette so it
 * reads green-grey, never pure black. In dark mode the tonal step alone carries the edge.
 */
export const elevation: { card: ViewStyle; raised: ViewStyle } = {
  card: Platform.select<ViewStyle>({
    web: { boxShadow: '0 1px 2px rgba(17, 24, 22, 0.04), 0 4px 16px rgba(17, 24, 22, 0.05)' },
    default: {
      shadowColor: '#111816',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 2,
    },
  })!,
  raised: Platform.select<ViewStyle>({
    web: { boxShadow: '0 2px 4px rgba(17, 24, 22, 0.05), 0 12px 32px rgba(17, 24, 22, 0.08)' },
    default: {
      shadowColor: '#111816',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 20,
      elevation: 5,
    },
  })!,
};
