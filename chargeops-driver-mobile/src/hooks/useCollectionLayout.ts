import { useWindowDimensions } from 'react-native';

import { useAdaptiveLayout } from '@/hooks/useAdaptiveLayout';
import { getCollectionLayout } from '@/utils/adaptiveLayout';

/** Grid columns + reading width for card lists in tab scenes. */
export function useCollectionLayout() {
  const { tabContentWidth } = useAdaptiveLayout();
  const { fontScale } = useWindowDimensions();
  return getCollectionLayout(tabContentWidth, fontScale);
}
