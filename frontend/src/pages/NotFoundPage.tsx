import { ArrowLeft, Sprout } from 'lucide-react';
import { Link } from 'react-router';
export function NotFoundPage() {
  return (
    <section className="page-shell flex min-h-[60vh] items-center justify-center py-16">
      <div className="surface w-full max-w-2xl overflow-hidden text-center">
        <div className="bg-forest-950 px-6 py-10 text-white sm:py-14">
          <Sprout size={32} className="mx-auto text-[#d9e9be]" aria-hidden="true" />
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-white/60">Error 404</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">ไม่พบหน้าที่ต้องการ</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/70">
            ลิงก์นี้อาจไม่ถูกต้อง หรือหน้าที่คุณกำลังมองหาไม่มีอยู่แล้ว
          </p>
        </div>
        <div className="p-6">
          <Link to="/" className="button-primary">
            <ArrowLeft size={17} aria-hidden="true" /> กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </section>
  );
}
