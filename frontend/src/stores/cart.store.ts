import { create } from 'zustand';
import type { CartItem, Product } from '../types';

interface CartState {
  items: CartItem[];
  ownerUserId: string | null;
  setCartOwner: (userId: string | null) => void;
  addItem: (product: Product, quantity?: number) => boolean;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
}

const cartStoragePrefix = 'local-farmer-market.cart.';

function cartStorageKey(userId: string) {
  return `${cartStoragePrefix}${encodeURIComponent(userId)}`;
}

function readUserCart(userId: string): CartItem[] {
  try {
    const stored = globalThis.localStorage?.getItem(cartStorageKey(userId));
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        'product' in item &&
        typeof item.product === 'object' &&
        item.product !== null &&
        'id' in item.product &&
        typeof item.product.id === 'string' &&
        'quantity' in item &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

function persistUserCart(userId: string | null, items: CartItem[]) {
  if (!userId) return;
  try {
    globalThis.localStorage?.setItem(cartStorageKey(userId), JSON.stringify(items));
  } catch {
    // Keep the current cart usable when browser storage is unavailable.
  }
}

function removeUserCart(userId: string | null) {
  if (!userId) return;
  try {
    globalThis.localStorage?.removeItem(cartStorageKey(userId));
  } catch {
    // Keep the current cart usable when browser storage is unavailable.
  }
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  ownerUserId: null,
  setCartOwner: (userId) =>
    set((state) => {
      if (state.ownerUserId === userId) return state;
      return { ownerUserId: userId, items: userId ? readUserCart(userId) : [] };
    }),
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
      const items = existing
        ? state.items.map((item) =>
            item.product.id === product.id
              ? { ...item, product, quantity: item.quantity + quantity }
              : item,
          )
        : [...state.items, { product, quantity }];
      persistUserCart(state.ownerUserId, items);
      return { items };
    });
    return added;
  },
  removeItem: (productId) =>
    set((state) => {
      const items = state.items.filter((item) => item.product.id !== productId);
      persistUserCart(state.ownerUserId, items);
      return { items };
    }),
  setQuantity: (productId, quantity) =>
    set((state) => {
      const items = state.items.flatMap((item) => {
        if (item.product.id !== productId) return [item];
        if (!Number.isFinite(quantity) || quantity <= 0 || item.product.stock < 1) return [];
        return [{ ...item, quantity: Math.min(Math.max(1, Math.floor(quantity)), item.product.stock) }];
      });
      persistUserCart(state.ownerUserId, items);
      return { items };
    }),
  clear: () => {
    removeUserCart(get().ownerUserId);
    set({ items: [] });
  },
}));
