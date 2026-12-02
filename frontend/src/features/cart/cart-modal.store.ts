import { create } from 'zustand';
import type { Product } from '../../types';

interface CartModalState {
  product: Product | null;
  open: (product: Product) => void;
  close: () => void;
}

export const useCartModalStore = create<CartModalState>((set) => ({
  product: null,
  open: (product) => set({ product }),
  close: () => set({ product: null }),
}));
