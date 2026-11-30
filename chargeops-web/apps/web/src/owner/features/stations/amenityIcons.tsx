import type { ComponentType } from 'react';
import type { Amenity } from '@chargeops/api';
import {
  IconCoffee,
  IconCreditCard,
  IconDroplet,
  IconParking,
  IconShield,
  IconShoppingBag,
  IconSofa,
  IconUsers,
  IconUtensils,
  IconWifi,
  type IconProps,
} from '@chargeops/ui';

/**
 * Owner-side icon for each station amenity (replaces `AMENITY_EMOJI`, which stays in
 * `@chargeops/api` for other surfaces). Restroom uses `IconUsers`: the set has no toilet glyph.
 */
export const AMENITY_ICON: Record<Amenity, ComponentType<IconProps>> = {
  wifi: IconWifi,
  food: IconUtensils,
  coffee: IconCoffee,
  parking: IconParking,
  security: IconShield,
  restroom: IconUsers,
  lounge: IconSofa,
  atm: IconCreditCard,
  carwash: IconDroplet,
  shop: IconShoppingBag,
};

export function AmenityIcon({ amenity, size = 16, className = '' }: { amenity: Amenity; size?: number; className?: string }) {
  const Icon = AMENITY_ICON[amenity] ?? IconShield;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" className={`shrink-0 ${className}`} />;
}
