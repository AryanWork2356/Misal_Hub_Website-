/** Shapes shared by the Petpooja integration. Pure types: no server code here. */
import type { Mode } from '@/lib/pricing';

/** A paid order as the Sheet script hands it over when an order is claimed for sending. */
export type PosOrder = {
  ref: string; razorpayOrderId: string; paymentId: string; createdAt: number;
  name: string; phone: string; email: string; type: string; address: string; lat: string; lng: string;
  subtotal: number; deliveryFee: number; discount: number; total: number; promo: string; notes: string;
  lines: { id: string; name: string; mode: Mode; qty: number; unit: number; total: number }[];
};

/** Where one website dish (in one menu: regular or Jain) lives in Petpooja. */
export type PosItem = {
  /** Petpooja item id; for a variation, the variation ITEM id */
  id: string;
  name: string;
  variation?: { id: string; name: string };
  /** fixed modifiers, e.g. if the outlet models "Jain" as an add-on. Their price is already inside the unit price. */
  addons?: { id: string; name: string; groupId: string; groupName: string; price: number; quantity?: number }[];
};

export type PosMapping = {
  /** whether item_discount / final_price are for the whole line or for one unit (to be confirmed by Petpooja) */
  discountBasis: 'line' | 'unit';
  /** null = send no tax. Website prices are final, so only tax already INSIDE the price is supported. */
  gst: null | { liability: 'restaurant' | 'vendor'; taxes: { id: string; name: string; percent: number }[] };
  /** Petpooja discount ids for our offer codes (blank if the POS has none) */
  discounts: Record<string, string>;
  /** website dish id -> Petpooja item, per menu */
  items: Record<string, Partial<Record<Mode, PosItem>>>;
};
