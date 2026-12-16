'use client';
import { useEffect, useState } from 'react';
import { fmtTime, hoursLabel, isOpenNow } from '@/lib/hours';
import { useOrderStatus } from '@/lib/useOrderStatus';

/** Open now, using the opening hours set in the CRM. Starts as "open" on the server, corrected on the client every 30 s. */
export function useIsOpen() {
  const { hours } = useOrderStatus();
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const tick = () => setOpen(isOpenNow(new Date(), hours));
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [hours]);
  return open;
}

/** "8 AM – 8 PM", following the CRM's Opens / Closes setting */
export function HoursText() {
  const { hours } = useOrderStatus();
  return <>{hoursLabel(hours)}</>;
}
/** "8 AM", the CRM's opening time */
export function OpensText() {
  const { hours } = useOrderStatus();
  return <>{fmtTime(hours.open)}</>;
}

export function OpenLive() {
  const open = useIsOpen();
  return (
    <span className="open-live" style={{ color: open ? '#4ade80' : '#f87171' }}>
      {open ? 'Open Now' : 'Closed'}
    </span>
  );
}

export function OpenBadge() {
  const open = useIsOpen();
  return (
    <span
      className="open-badge"
      style={{ background: open ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: open ? '#16a34a' : '#dc2626' }}
    >
      {open ? 'Open Now' : 'Closed'}
    </span>
  );
}
