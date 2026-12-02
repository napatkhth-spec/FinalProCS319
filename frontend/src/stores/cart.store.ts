import { create } from 'zustand';
import type { CartItem, Product } from '../types';

interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => boolean;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (product, quantity = 1) => {
    if (product.status !== 'ACTIVE' || product.stock < 1) return false;
    if (!Number.isSafeInteger(quantity) || quantity < 1) return false;
    let added = true;
    set((state) => {
      const existing = state.items.find((item) => item.product.id === product.id);
      if ((existing?.quantity ?? 0) + quantity > product.stock) {
        added = false;
        return state;
      }
      return existing
        ? {
            items: state.items.map((item) =>
              item.product.id === product.id
                ? { ...item, product, quantity: item.quantity + quantity }
                : item,
            ),
          }
        : { items: [...state.items, { product, quantity }] };
    });
    return added;
  },
  removeItem: (productId) =>
    set((state) => ({ items: state.items.filter((item) => item.product.id !== productId) })),
  setQuantity: (productId, quantity) =>
    set((state) => ({
      items: state.items.flatMap((item) => {
        if (item.product.id !== productId) return [item];
        if (!Number.isFinite(quantity) || quantity <= 0 || item.product.stock < 1) return [];
        return [{ ...item, quantity: Math.min(Math.max(1, Math.floor(quantity)), item.product.stock) }];
      }),
    })),
  clear: () => set({ items: [] }),
}));
