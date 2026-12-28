import { create } from 'zustand';
import { readJSON, writeJSON } from '@/lib/storage';

const KEY = 'amruni_cart';
type Cart = { items: Record<string, number>; load: () => Promise<void>; set: (id: string, qty: number) => void; /** Takes away what was paid for and leaves anything added since. Null is everything. */ bought: (what: Record<string, number> | null) => Promise<void> };
/** Product id → how many. Kept on the phone and cleared at sign-out. */
export const useCart = create<Cart>((set, get) => ({
  items: {},
  load: async () => set({ items: await readJSON<Record<string, number>>(KEY, {}) }),
  set: (id, qty) => { const items = { ...get().items }; if (qty > 0) items[id] = Math.min(10, qty); else delete items[id]; set({ items }); void writeJSON(KEY, items); },
  bought: async (what) => {
    const items = await readJSON<Record<string, number>>(KEY, {});
    for (const [id, n] of Object.entries(what ?? items)) { if ((items[id] ?? 0) > n) items[id] -= n; else delete items[id]; }
    set({ items }); await writeJSON(KEY, items);
  },
}));
export const useCartCount = () => useCart((s) => Object.values(s.items).reduce((a, b) => a + b, 0));
