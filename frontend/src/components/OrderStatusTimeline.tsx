import type { Order } from '../types';

const stages: Array<{ status: Order['status']; label: string }> = [
  { status: 'PENDING', label: 'สั่งซื้อแล้ว' },
  { status: 'CONFIRMED', label: 'ร้านยืนยันแล้ว' },
  { status: 'PROCESSING', label: 'กำลังเตรียมสินค้า' },
  { status: 'SHIPPED', label: 'กำลังจัดส่ง' },
  { status: 'DELIVERED', label: 'จัดส่งสำเร็จ' },
];

export function OrderStatusTimeline({ status }: { status: Order['status'] }) {
  if (status === 'CANCELLED') {
    return (
      <p className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-stone-700">
        คำสั่งซื้อนี้ถูกยกเลิก
      </p>
    );
  }
  const currentIndex = stages.findIndex((stage) => stage.status === status);
  return (
    <ol
      aria-label="ลำดับสถานะคำสั่งซื้อ"
      className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-white p-3 sm:grid-cols-5"
    >
      {stages.map((stage, index) => (
        <li
          key={stage.status}
          aria-current={index === currentIndex ? 'step' : undefined}
          className={`flex items-center gap-2 text-xs leading-5 ${index <= currentIndex ? 'font-semibold text-forest-900' : 'text-stone-400'}`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${index <= currentIndex ? 'bg-forest-800 text-white' : 'bg-stone-100 text-stone-500'}`}
          >
            {index + 1}
          </span>
          {stage.label}
        </li>
      ))}
    </ol>
  );
}
