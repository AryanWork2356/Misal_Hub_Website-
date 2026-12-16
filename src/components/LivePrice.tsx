'use client';
import { useOrderStatus } from '@/lib/useOrderStatus';

/** A dish's regular price as set in the CRM (falls back to the website's own price until the CRM answers). */
export function LivePrice({ id, p, empty = '' }: { id: string; p: number | null | undefined; empty?: string }) {
  const { prices } = useOrderStatus();
  const v = prices[id] > 0 ? prices[id] : p;
  return <>{v == null ? empty : `₹${v}`}</>;
}
