import { DELIVERY, freeDelivery, rupee } from '@/lib/pricing';

/** "Add ₹149 more for FREE delivery" with a progress line; turns green once the food total reaches the limit. */
export default function FreeDeliveryBar({ sum, className = '' }: { sum: number; className?: string }) {
  const f = freeDelivery(sum);
  return (
    <div className={`fd${f.unlocked ? ' is-on' : ''}${className ? ` ${className}` : ''}`} role="status">
      <p>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {f.unlocked
            ? <path d="M5 13l4 4L19 7" />
            : <><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h7M15.5 17l-2-9H11M13.5 8H17l2 6M4 13h6v-3H5z" /></>}
        </svg>
        {f.unlocked ? (
          <span><b>Free delivery unlocked!</b> You pay ₹0 for delivery.</span>
        ) : sum > 0 ? (
          <span>Order <b>{rupee(f.remaining)} more</b> for <b>FREE delivery</b></span>
        ) : (
          <span><b>FREE delivery</b> on orders of {rupee(DELIVERY.freeFrom)} or more</span>
        )}
      </p>
      <div className="fd-track" aria-hidden="true"><i style={{ width: `${f.percent}%` }} /></div>
    </div>
  );
}
