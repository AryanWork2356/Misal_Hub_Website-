'use client';
import Link from 'next/link';
import { useOrderStatus } from '@/lib/useOrderStatus';

/** A dish name, description or photo as changed on the CRM's Menu screen; otherwise what the page already has. */
export function LiveName({ id, name }: { id: string; name: string }) {
  return <>{useOrderStatus().extras.edits[id]?.name ?? name}</>;
}
export function LiveNote({ id, note, className }: { id: string; note?: string; className?: string }) {
  const v = useOrderStatus().extras.edits[id]?.note ?? note;
  return v ? <span className={className}>{v}</span> : null;
}
export function LivePhoto({ id, alt, children }: { id: string; alt: string; children: React.ReactNode }) {
  const src = useOrderStatus().extras.edits[id]?.img;
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt} loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <>{children}</>;
}

/** Dishes added on the CRM's Menu screen, listed on the browse page. Nothing is shown when there are none. */
export function AddedDishes({ classes }: { classes: { section: string; wrap: string; box: string } }) {
  const { added } = useOrderStatus().extras;
  if (!added.length) return null;
  return (
    <section className={classes.section}>
      <div className={classes.wrap}>
        <div className={classes.box}>
          <h3>New on the menu</h3>
          <ul>{added.map((a) => (
            <li key={a.id}><Link href="/menu">
              <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.img && <img src={a.img} alt="" width={50} height={50} loading="lazy" decoding="async" style={{ borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />}
                <span>{a.name}</span>
              </span>
              <strong>₹{a.price}</strong>
            </Link></li>
          ))}</ul>
        </div>
      </div>
    </section>
  );
}
