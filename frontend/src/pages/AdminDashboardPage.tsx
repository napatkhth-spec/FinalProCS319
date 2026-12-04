import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ClipboardCheck, Tags, PackageCheck, ShoppingBag, Users } from 'lucide-react';
import { listCategories } from '../features/categories/category.service';
import { listPendingFarmers } from '../features/farmers/farmer.service';
import { PageHeader } from '../components/PageHeader';
import { getAdminDashboardSummary } from '../features/admin/admin-dashboard.service';

export function AdminDashboardPage() {
  const pendingFarmers = useQuery({
    queryKey: ['admin', 'farmer-approvals'],
    queryFn: listPendingFarmers,
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const summary = useQuery({ queryKey: ['admin', 'dashboard-summary'], queryFn: getAdminDashboardSummary });

  return (
    <section className="space-y-7">
      <PageHeader
        eyebrow="ศูนย์จัดการ Marketplace"
        title="ภาพรวมระบบ"
        description="ติดตามงานสำคัญและไปยังเครื่องมือจัดการได้อย่างรวดเร็ว"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {summary.isError && (
          <div className="surface sm:col-span-2 p-4">
            <p role="alert" className="text-sm text-red-700">
              โหลดภาพรวมระบบไม่สำเร็จ
            </p>
            <button
              type="button"
              onClick={() => void summary.refetch()}
              disabled={summary.isFetching}
              className="mt-1 min-h-9 text-sm font-medium text-green-800 underline disabled:opacity-50"
            >
              {summary.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
            </button>
          </div>
        )}
        {summary.isSuccess &&
          [
            { title: 'ผู้ใช้งาน', value: summary.data.userCount, Icon: Users },
            { title: 'ร้านค้าเกษตรกร', value: summary.data.farmerCount, Icon: PackageCheck },
            { title: 'สินค้าเปิดขาย', value: summary.data.activeProductCount, Icon: Tags },
            { title: 'คำสั่งซื้อทั้งหมด', value: summary.data.orderCount, Icon: ShoppingBag },
            { title: 'คำสั่งซื้อรอยืนยัน', value: summary.data.pendingOrderCount, Icon: ClipboardCheck },
          ].map(({ title, value, Icon }) => (
            <article key={title} className="surface flex items-center justify-between gap-3 p-5">
              <div>
                <p className="text-sm font-semibold text-muted">{title}</p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-forest-950">
                  {value.toLocaleString('th-TH')}
                </p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-800">
                <Icon size={22} aria-hidden="true" />
              </span>
            </article>
          ))}
        <article className="surface border-harvest-100 bg-gradient-to-br from-white to-harvest-50/60 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-muted">ร้านค้ารออนุมัติ</p>
              {pendingFarmers.isPending ? (
                <p role="status" className="mt-2 text-sm text-stone-500">
                  กำลังโหลดจำนวน…
                </p>
              ) : pendingFarmers.isError ? (
                <div className="mt-2">
                  <p role="alert" className="text-sm text-red-700">
                    โหลดจำนวนคำขอไม่สำเร็จ
                  </p>
                  <button
                    type="button"
                    onClick={() => void pendingFarmers.refetch()}
                    disabled={pendingFarmers.isFetching}
                    className="mt-1 min-h-9 rounded-md px-2 text-sm font-medium text-green-800 underline disabled:opacity-50"
                  >
                    ลองอีกครั้ง
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight text-forest-950">
                  {pendingFarmers.data.length.toLocaleString('th-TH')}
                </p>
              )}
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-harvest-100 text-forest-900">
              <ClipboardCheck size={22} aria-hidden="true" />
            </span>
          </div>
          <Link to="/admin/farmer-approvals" className="button-primary mt-5">
            ตรวจสอบคำขอ <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>

        <article className="surface bg-gradient-to-br from-white to-forest-50/65 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-muted">หมวดหมู่สินค้า</p>
              {categories.isPending ? (
                <p role="status" className="mt-2 text-sm text-stone-500">
                  กำลังโหลดจำนวน…
                </p>
              ) : categories.isError ? (
                <div className="mt-2">
                  <p role="alert" className="text-sm text-red-700">
                    โหลดจำนวนหมวดหมู่ไม่สำเร็จ
                  </p>
                  <button
                    type="button"
                    onClick={() => void categories.refetch()}
                    disabled={categories.isFetching}
                    className="mt-1 min-h-9 rounded-md px-2 text-sm font-medium text-green-800 underline disabled:opacity-50"
                  >
                    ลองอีกครั้ง
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight text-forest-950">
                  {categories.data.length.toLocaleString('th-TH')}
                </p>
              )}
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-800">
              <Tags size={22} aria-hidden="true" />
            </span>
          </div>
          <Link to="/admin/categories" className="button-secondary mt-5">
            จัดการหมวดหมู่ <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </article>
      </div>

      <section className="surface overflow-hidden">
        <div className="bg-forest-950 px-5 py-5 text-white sm:px-7">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#d9e9be]">การทำงานวันนี้</p>
          <h2 className="mt-1 text-xl font-bold">เครื่องมือดูแลแพลตฟอร์ม</h2>
          <p className="mt-1 text-sm text-white/70">เปิดงานที่ต้องตรวจสอบหรือจัดระเบียบหมวดหมู่สินค้า</p>
        </div>
        <div className="flex flex-wrap gap-3 p-5 sm:p-7">
          <Link to="/admin/orders" className="button-secondary">
            จัดการคำสั่งซื้อ
          </Link>
          <Link to="/admin/farmer-approvals" className="button-secondary">
            คำขอเปิดร้านค้า
          </Link>
          <Link to="/admin/categories" className="button-secondary">
            หมวดหมู่สินค้า
          </Link>
        </div>
      </section>
    </section>
  );
}
