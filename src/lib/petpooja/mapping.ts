/**
 * Website dishes <-> Petpooja items. suggestMapping() drafts the file from a "Fetch Menu" answer by matching names;
 * checkMapping() lists what is still missing or priced differently. A person must review the draft.
 */
import type { Category } from '@/data/menu';
import type { Mode } from '@/lib/pricing';
import type { PosItem, PosMapping } from './types';

export type FetchedMenu = {
  items?: { itemid: string; itemname: string; price?: string; active?: string; variation?: { id: string; variationid?: string; name: string; price?: string; active?: string }[] }[];
};
export type Sellable = { id: string; name: string; mode: Mode; price: number };

const TEST_ITEM = 'test-1rs';
const key = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

/** every dish + menu a customer can pay for */
export function sellable(menu: Category[]): Sellable[] {
  const out: Sellable[] = [];
  for (const c of menu) for (const i of c.items) {
    if (i.id === TEST_ITEM) continue;
    if (typeof i.p === 'number') out.push({ id: i.id, name: i.name, mode: 'regular', price: i.p });
    if (typeof i.j === 'number') out.push({ id: i.id, name: i.name, mode: 'jain', price: i.j });
  }
  return out;
}

type Candidate = { item: PosItem; price: number };

function candidates(fetched: FetchedMenu): Map<string, Candidate[]> {
  const by = new Map<string, Candidate[]>();
  const add = (label: string, c: Candidate) => { const k = key(label); by.set(k, [...(by.get(k) ?? []), c]); };
  for (const it of fetched.items ?? []) {
    if (it.active === '0') continue;
    const variations = (it.variation ?? []).filter((v) => v.active !== '0');
    if (!variations.length) add(it.itemname, { item: { id: it.itemid, name: it.itemname }, price: Number(it.price) });
    for (const v of variations) add(`${it.itemname} ${v.name}`, { item: { id: v.id, name: it.itemname, variation: { id: v.variationid ?? '', name: v.name } }, price: Number(v.price) });
  }
  return by;
}

export function suggestMapping(menu: Category[], fetched: FetchedMenu): { items: PosMapping['items']; unmatched: Sellable[]; priceDifferences: string[] } {
  const by = candidates(fetched);
  const items: PosMapping['items'] = {}, unmatched: Sellable[] = [], priceDifferences: string[] = [];
  for (const s of sellable(menu)) {
    const names = s.mode === 'jain' ? [`${s.name} Jain`, `Jain ${s.name}`] : [s.name, `${s.name} Regular`];
    const found = names.flatMap((n) => by.get(key(n)) ?? []);
    if (found.length !== 1) { unmatched.push(s); continue; }          // none, or more than one: a person decides
    items[s.id] = { ...items[s.id], [s.mode]: found[0].item };
    if (found[0].price !== s.price) priceDifferences.push(`${s.name}${s.mode === 'jain' ? ' (Jain)' : ''}: website Rs ${s.price}, Petpooja Rs ${found[0].price}`);
  }
  return { items, unmatched, priceDifferences };
}

export function checkMapping(menu: Category[], mapping: PosMapping): { missing: Sellable[]; unknownIds: string[]; repeated: string[] } {
  const missing = sellable(menu).filter((s) => !mapping.items[s.id]?.[s.mode]?.id);
  const ours = new Set(menu.flatMap((c) => c.items.map((i) => i.id)));
  const unknownIds = Object.keys(mapping.items).filter((id) => !ours.has(id));
  const used = new Map<string, string[]>();
  for (const [id, modes] of Object.entries(mapping.items)) for (const [mode, m] of Object.entries(modes)) {
    if (!m?.id) continue;
    const k = `${m.id}|${(m.addons ?? []).map((a) => a.id).join(',')}`;
    used.set(k, [...(used.get(k) ?? []), `${id} (${mode})`]);
  }
  return { missing, unknownIds, repeated: [...used.values()].filter((v) => v.length > 1).map((v) => v.join(' and ')) };
}
