export const SHIPPING_FEE_PER_SHOP = 10;

export function calculateShippingTotal(shopCount: number): number {
  return shopCount * SHIPPING_FEE_PER_SHOP;
}
