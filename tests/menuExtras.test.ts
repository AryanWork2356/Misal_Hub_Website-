import { describe, expect, it } from 'vitest';
import { MENU } from '../src/data/menu';
import { extrasFrom, withExtras } from '../src/lib/menuExtras';
import { priceCart } from '../src/lib/pricing';

const CRM = 'https://app.example.com/';
const x = extrasFrom({
  edits: { 'usal-pav': { name: 'Usal Pav Deluxe', img: '/api/public/dish-image/4?v=9' }, 'misal-pav': { img: 'https://evil.example/x.png' }, '../x': { name: 'no' } },
  added: [{ id: 'crm-7', cat: 'snacks', catName: 'Snacks', name: 'Kharvas', price: 60, jain: true, img: '/api/public/dish-image/7?v=1' }, { id: 'bad', cat: 'x', name: 'no', price: 5 }, { id: 'crm-8', cat: 'sweets', catName: 'Sweets', name: 'Modak', price: 30 }],
}, CRM);

describe('dishes changed on the CRM menu screen', () => {
  it('keeps only sensible data and only the CRM\'s own photo addresses', () => {
    expect(x.added.map((a) => a.id)).toEqual(['crm-7', 'crm-8']);
    expect(x.edits['usal-pav'].img).toBe('https://app.example.com/api/public/dish-image/4?v=9');
    expect(x.edits['misal-pav'].img).toBeUndefined();
    expect(x.edits['../x']).toBeUndefined();
  });
  it('renames, adds new dishes and new categories without touching the built-in list', () => {
    const menu = withExtras(MENU, x);
    const all = menu.flatMap((c) => c.items);
    expect(all.find((i) => i.id === 'usal-pav')?.name).toBe('Usal Pav Deluxe');
    expect(all.find((i) => i.id === 'crm-7')?.p).toBe(60);
    expect(menu.at(-1)?.name).toBe('Sweets');
    expect(MENU.flatMap((c) => c.items).some((i) => i.id === 'crm-7')).toBe(false);
  });
  it('lets a new dish be ordered at the server\'s price, and refuses it once it is gone', () => {
    const r = priceCart([{ id: 'crm-7', mode: 'regular', qty: 2 }, { id: 'crm-7', mode: 'jain', qty: 1 }], {}, withExtras(MENU, x));
    expect(r.ok && r.subtotal).toBe(180);
    expect(priceCart([{ id: 'crm-7', mode: 'regular', qty: 1 }]).ok).toBe(false);
  });
});
