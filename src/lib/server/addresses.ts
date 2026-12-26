import 'server-only';
import { askCrm } from './crm';

/** A delivery address this account has used before. The CRM keeps the list; position and distance were worked out by us. */
export type SavedAddress = { id: number; flat: string; street: string; address: string; lat: number; lng: number; distanceKm: number };

export async function savedAddresses(email: string): Promise<SavedAddress[]> {
  const r = await askCrm<{ addresses?: SavedAddress[] }>('/api/integration/customer', { event: 'address.list', email });
  return Array.isArray(r?.addresses) ? r.addresses : [];
}
