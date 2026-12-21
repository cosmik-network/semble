const PROMO_ENDS_AT = Date.parse('2027-02-01T00:00:00Z');

export const isRecapPromoLive = () => Date.now() < PROMO_ENDS_AT;

export type RecapPromoPlacement =
  | 'home'
  /** Guests' network banner on home */
  | 'home-network'
  | 'explore'
  /** The viewer's own recap, on the network banner */
  | 'explore-personal'
  | 'profile'
  | 'landing';

export const getRecapDismissedCookie = (placement: RecapPromoPlacement) =>
  `recap-2026-dismissed-${placement}`;
