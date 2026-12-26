/**
 * What the CRM's Menu screen changes on top of the website's own dish list (src/data/menu.ts):
 * new names, descriptions and photos, and brand-new dishes (ids "crm-<number>"). Prices come separately.
 * Used by the server (checkout) and the browser (menu pages).
 */
import type { Category, Item } from '@/data/menu';

export type Added = { id: string; cat: string; catName: string; name: string; note: string; price: number; jain: boolean; img?: string };
export type Extras = { edits: Record<string, { name?: string; note?: string; img?: string }>; added: Added[] };
export const NO_EXTRAS: Extras = { edits: {}, added: [] };

const EDIT_ID = /^(jain:)?[a-z0-9-]{1,60}$/i;
const PHOTO = /^\/api\/public\/dish-image\/\d{1,9}\?v=\d{1,15}$/;
const text = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** Read the CRM's answer, dropping anything odd. Photos must be the CRM's own dish photos (`base` = CRM address). */
export function extrasFrom(v: unknown, base: string): Extras {
  const o = (v ?? {}) as { edits?: unknown; added?: unknown };
  const img = (p: unknown) => (typeof p === 'string' && PHOTO.test(p) ? base.replace(/\/+$/, '') + p : undefined);
  const edits: Extras['edits'] = {};
  if (o.edits && typeof o.edits === 'object' && !Array.isArray(o.edits)) {
    for (const [id, raw] of Object.entries(o.edits as Record<string, Record<string, unknown>>).slice(0, 500)) {
      if (!EDIT_ID.test(id) || !raw) continue;
      const name = text(raw.name, 80), photo = img(raw.img);
      edits[id] = { ...(name ? { name } : {}), ...(typeof raw.note === 'string' ? { note: text(raw.note, 300) } : {}), ...(photo ? { img: photo } : {}) };
    }
  }
  const added: Added[] = [];
  for (const raw of (Array.isArray(o.added) ? o.added : []).slice(0, 200) as Record<string, unknown>[]) {
    const id = text(raw?.id, 20), name = text(raw?.name, 80), price = Number(raw?.price), cat = text(raw?.cat, 60);
    if (!/^crm-\d{1,9}$/.test(id) || !name || !cat || !Number.isFinite(price) || price < 1 || price > 50_000) continue;
    added.push({ id, name, cat, catName: text(raw.catName, 60) || cat, note: text(raw.note, 300), price: Math.round(price), jain: raw.jain === true, img: img(raw.img) });
  }
  return { edits, added };
}

/** The dish list as customers should see it. */
export function withExtras(menu: Category[], x: Extras = NO_EXTRAS): Category[] {
  if (!Object.keys(x.edits).length && !x.added.length) return menu;
  const cats = menu.map((c) => ({
    ...c,
    items: c.items.map((it): Item => {
      const r = x.edits[it.id], j = x.edits[`jain:${it.id}`];
      if (!r && !j) return it;
      return { ...it, ...(r?.name ? { name: r.name } : {}), ...(r?.note !== undefined ? { note: r.note } : {}), ...(r?.img ? { src: r.img } : {}),
        ...(j?.note !== undefined ? { jn: j.note } : {}), ...(j?.img ? { jsrc: j.img } : {}) };
    }),
  }));
  for (const a of x.added) {
    let c = cats.find((k) => k.id === a.cat);
    if (!c) { c = { id: a.cat, name: a.catName, blurb: '', items: [] }; cats.push(c); }
    c.items.push({ id: a.id, name: a.name, p: a.price, note: a.note || undefined, ...(a.jain ? { j: a.price } : {}), ...(a.img ? { src: a.img, jsrc: a.img } : {}) });
  }
  return cats;
}
