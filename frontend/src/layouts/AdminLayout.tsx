import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { ClipboardCheck, LayoutDashboard, Menu, ShoppingBag, Tags, X } from 'lucide-react';
import { NotificationViewport } from '../components/NotificationViewport';

const adminNav = [
  { to: '/admin', label: 'ภาพรวม', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'จัดการคำสั่งซื้อ', icon: ShoppingBag, end: false },
  { to: '/admin/farmer-approvals', label: 'อนุมัติร้านค้า', icon: ClipboardCheck, end: false },
  { to: '/admin/categories', label: 'หมวดหมู่สินค้า', icon: Tags, end: false },
];

export function AdminLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-forest-50 text-forest-900' : 'text-stone-600 hover:bg-stone-50 hover:text-forest-900'}`;

  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <header className="border-b border-forest-950/15 bg-forest-950 text-white">
        <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
              <LayoutDashboard size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold sm:text-base">ศูนย์จัดการ Marketplace</p>
              <p className="hidden text-xs text-white/65 sm:block">Local Farmer Market · ผู้ดูแลระบบ</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden min-h-10 items-center rounded-xl border border-white/25 px-3 text-sm font-medium text-white transition hover:bg-white/10 sm:inline-flex"
            >
              กลับหน้าร้าน
            </Link>
            <button
              type="button"
              aria-label={isMobileMenuOpen ? 'ปิดเมนูผู้ดูแลระบบ' : 'เปิดเมนูผู้ดูแลระบบ'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="admin-navigation-links"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-white hover:bg-white/10 focus-visible:outline-white md:hidden"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[88rem] flex-1 md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-line bg-white p-4 md:block lg:p-5">
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">จัดการระบบ</p>
          <nav aria-label="เมนูผู้ดูแลระบบ" className="space-y-1">
            {adminNav.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/admin'} className={navLinkClass}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <Link
            to="/"
            className="mt-8 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted transition hover:bg-stone-50 hover:text-forest-900"
          >
            <span aria-hidden="true">←</span> กลับไปหน้าร้านค้า
          </Link>
        </aside>
        <div className="min-w-0">
          {isMobileMenuOpen && (
            <nav
              id="admin-navigation-links"
              aria-label="เมนูผู้ดูแลระบบ"
              className="space-y-1 border-b border-line bg-white p-3 md:hidden"
            >
              {adminNav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/admin'}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-muted"
              >
                ← กลับหน้าร้านค้า
              </Link>
            </nav>
          )}
          <main className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
      <NotificationViewport />
    </div>
  );
}
