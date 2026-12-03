import { Outlet } from 'react-router';
import { Sprout } from 'lucide-react';

export function AppLayout() {
  return (
    <div className="app-shell">
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      <footer className="mt-auto shrink-0 border-t border-line bg-white">
        <div className="mx-auto flex max-w-[82rem] flex-col gap-2 px-5 py-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="inline-flex items-center gap-2 font-semibold text-forest-900">
            <Sprout size={17} aria-hidden="true" /> Local Farmer Market
          </span>
          <span>เชื่อมผลผลิตท้องถิ่นกับทุกบ้านอย่างใส่ใจ</span>
        </div>
      </footer>
    </div>
  );
}
