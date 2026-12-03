import type { Product } from '../../types';

export type ProductMenuAction = 'edit' | 'archive' | 'restore' | 'delete';

export function getProductMenuActions(status: Product['status']): ProductMenuAction[] {
  return ['edit', status === 'INACTIVE' ? 'restore' : 'archive', 'delete'];
}

export function getProductMenuActionLabel(action: ProductMenuAction): string {
  const labels: Record<ProductMenuAction, string> = {
    edit: 'แก้ไขข้อมูลสินค้า',
    archive: 'เก็บเข้าคลัง',
    restore: 'นำกลับมาขาย',
    delete: 'ลบสินค้าถาวร',
  };
  return labels[action];
}
