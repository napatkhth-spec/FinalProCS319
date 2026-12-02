import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { Menu, ShoppingBasket, ShoppingCart, Sprout, X } from 'lucide-react';
import { useCartStore } from '../stores/cart.store';
import { useAuthStore } from '../stores/auth.store';
import { logoutFromBackend } from '../features/auth/auth.service';
import { queryClient } from '../lib/query-client';
import { AddToCartModalHost } from '../features/cart/AddToCartModalHost';
import { NotificationViewport } from '../components/NotificationViewport';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-forest-50 text-forest-900' : 'text-stone-600 hover:bg-stone-50 hover:text-forest-900'}`;

export function MainLayout() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [logoutError, setLogoutError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const count = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));

  async function handleSignOut() {
    setLogoutError('');
    setIsSigningOut(true);
    try {
      await logoutFromBackend();
      clearSession();
      queryClient.clear();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
      clearSession();
      queryClient.clear();
      navigate('/login', { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  }

  function closeMobileMenu() {
    setIsMobileMenuOpen(false);
  }

  async function handleMobileSignOut() {
    closeMobileMenu();
    await handleSignOut();
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur-md">
        <nav aria-label="เมนูหลัก" className="mx-auto flex max-w-[82rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" onClick={closeMobileMenu} className="flex min-h-11 min-w-0 items-center gap-3 rounded-xl focus-visible:outline-forest-700">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-800 text-white shadow-sm">
              <ShoppingBasket size={21} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-tight text-forest-950 sm:text-base">Local Farmer Market</span>
              <span className="hidden text-[11px] font-medium text-muted sm:block">ตลาดชุมชนเพื่อเกษตรกรไทย</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={isMobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="main-navigation-links"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-forest-900 transition hover:bg-forest-50 focus-visible:outline-forest-700 md:hidden"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          <div id="main-navigation-links" className={`${isMobileMenuOpen ? 'flex' : 'hidden'} order-3 w-full flex-col gap-1 border-t border-line pt-3 md:order-none md:flex md:w-auto md:flex-row md:items-center md:gap-1 md:border-0 md:pt-0`}>
            <NavLink to="/products" onClick={closeMobileMenu} className={navClass}>สินค้าเกษตร</NavLink>
            {user && (
              <>
                <NavLink to="/farmer/dashboard" onClick={closeMobileMenu} className={navClass}>ร้านของฉัน</NavLink>
                {user.roles.includes('BUYER') && <NavLink to="/orders" onClick={closeMobileMenu} className={navClass}>คำสั่งซื้อ</NavLink>}
                {user.roles.includes('BUYER') && <NavLink to="/addresses" onClick={closeMobileMenu} className={navClass}>ที่อยู่</NavLink>}
                {user.roles.includes('ADMIN') && <NavLink to="/admin" onClick={closeMobileMenu} className={navClass}>ผู้ดูแลระบบ</NavLink>}
                <span className="mt-1 border-t border-line px-3 pt-3 text-sm text-muted md:mt-0 md:border-0 md:px-2 md:pt-0">ยินดีต้อนรับ {user.name}</span>
                <Link to="/cart" aria-label={`ตะกร้าสินค้า มี ${count} ชิ้น`} onClick={closeMobileMenu} className="relative inline-flex min-h-11 items-center justify-start gap-2 rounded-xl px-3 text-sm font-semibold text-forest-900 transition hover:bg-forest-50 focus-visible:outline-forest-700 md:ml-1 md:justify-center md:px-2">
                  <ShoppingCart size={19} aria-hidden="true" />
                  <span className="text-xs font-bold tabular-nums"><span className="md:hidden">ตะกร้า · </span>{count}</span>
                  {count > 0 && <span className="absolute left-6 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white md:left-6" />}
                </Link>
                <button type="button" disabled={isSigningOut} onClick={isMobileMenuOpen ? handleMobileSignOut : handleSignOut} className="min-h-11 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 md:text-center">
                  {isSigningOut ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}
                </button>
              </>
            )}
            {!user && isInitialized && (
              <>
                <NavLink to="/login" onClick={closeMobileMenu} className={navClass}>เข้าสู่ระบบ</NavLink>
                <NavLink to="/register" onClick={closeMobileMenu} className={({ isActive }) => `inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-bold text-white transition ${isActive ? 'bg-forest-950' : 'bg-forest-800 hover:bg-forest-900'}`}>สมัครสมาชิก</NavLink>
                <Link to="/cart" aria-label={`ตะกร้าสินค้า มี ${count} ชิ้น`} onClick={closeMobileMenu} className="relative inline-flex min-h-11 items-center justify-start gap-2 rounded-xl px-3 text-sm font-semibold text-forest-900 transition hover:bg-forest-50 focus-visible:outline-forest-700 md:ml-1 md:justify-center md:px-2">
                  <ShoppingCart size={19} aria-hidden="true" />
                  <span className="text-xs font-bold tabular-nums"><span className="md:hidden">ตะกร้า · </span>{count}</span>
                  {count > 0 && <span className="absolute left-6 top-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white md:left-6" />}
                </Link>
              </>
            )}
            {!isInitialized && <span role="status" className="px-3 py-2 text-sm text-muted">กำลังเริ่มต้น…</span>}
          </div>
        </nav>
      </header>
      {logoutError && <p role="alert" className="mx-auto max-w-6xl px-5 pt-3 text-sm text-red-700">{logoutError}</p>}
      <main className="min-h-[70vh]"><Outlet /></main>
      <footer className="mt-12 border-t border-line bg-white">
        <div className="mx-auto flex max-w-[82rem] flex-col gap-2 px-5 py-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="inline-flex items-center gap-2 font-semibold text-forest-900"><Sprout size={17} aria-hidden="true" /> Local Farmer Market</span>
          <span>เชื่อมผลผลิตท้องถิ่นกับทุกบ้านอย่างใส่ใจ</span>
        </div>
      </footer>
      <AddToCartModalHost />
      <NotificationViewport />
    </div>
  );
}
