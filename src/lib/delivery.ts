/** Delivery rules in a tiny file with no imports, so the header can use them without pulling in the menu. */
/** Delivery rules. The CRM (Settings -> Delivery) overrides nearFee, farFee and maxKm; these are the fallback. */
export type DeliveryRules = { nearKm: number; nearFee: number; farFee: number; maxKm: number; freeFrom: number };
export const DELIVERY: DeliveryRules = {
  /** up to this distance (inclusive) the "near" fee applies */
  nearKm: 1,
  /** fee (₹) up to nearKm */
  nearFee: 50,
  /** fee (₹) beyond nearKm, up to maxKm */
  farFee: 80,
  /** farther than this -> we do not deliver */
  maxKm: 5,
  /** food total (₹, before any offer discount) from which delivery is free */
  freeFrom: 500,
};
