import type { Order } from '../../types';

export function canBuyerConfirmDelivery(
  status: Order['status'],
  ownsOrder: boolean,
  hasBuyerRole: boolean,
): boolean {
  return status === 'SHIPPED' && ownsOrder && hasBuyerRole;
}
