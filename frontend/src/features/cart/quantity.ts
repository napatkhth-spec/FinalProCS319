export function parseCartQuantity(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) && quantity > 0 ? quantity : null;
}

export function getCartQuantityError(value: string, availableStock: number): string | null {
  const quantity = parseCartQuantity(value);
  if (quantity === null) return 'กรุณาระบุจำนวนเต็มตั้งแต่ 1 ขึ้นไป';
  if (availableStock < 1) return 'สินค้านี้หมดแล้ว';
  if (quantity > availableStock)
    return `จำนวนต้องไม่เกิน ${availableStock} ${availableStock === 1 ? 'ชิ้น' : 'หน่วย'}`;
  return null;
}

export function formatBaht(value: number): string {
  return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(value);
}
