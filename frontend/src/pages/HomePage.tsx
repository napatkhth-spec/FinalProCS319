import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ArrowRight, BadgeCheck, Leaf, MapPin, Sprout, Truck } from 'lucide-react';
import { listCategories } from '../features/categories/category.service';
import { listProducts } from '../features/products/product.service';
import { ProductCard } from '../features/products/ProductCard';

export function HomePage() {
  const products = useQuery({
    queryKey: ['home', 'featured-products'],
    queryFn: () => listProducts({ page: 1, pageSize: 4 }),
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: listCategories });

  return (
    <div className="overflow-hidden">
      <section className="relative isolate overflow-hidden bg-forest-950 text-white">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-32 -z-10 h-[30rem] w-[30rem] rounded-full border-[5rem] border-white/[0.04] sm:right-0 sm:top-[-15rem] sm:h-[45rem] sm:w-[45rem]"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[-8rem] left-[38%] -z-10 h-72 w-72 rounded-full bg-forest-700/35 blur-3xl"
        />
        <div className="mx-auto grid max-w-[82rem] items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-sm font-medium text-white/90">
              <Sprout size={17} aria-hidden="true" /> จากชุมชน ส่งตรงถึงบ้าน
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              ของดีจากสวนไทย
              <br />
              <span className="text-[#d9e9be]">ใกล้บ้านคุณกว่าที่เคย</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
              เลือกซื้อผลผลิตตามฤดูกาลจากเกษตรกรโดยตรง สนับสนุนชุมชน และรู้ที่มาของอาหารในทุกมื้อ
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="button-primary min-h-12 bg-[#e1edcf] px-5 text-forest-950 shadow-none hover:bg-white"
              >
                เลือกซื้อสินค้า <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="button-secondary min-h-12 border-white/25 bg-white/5 px-5 text-white hover:bg-white/10 hover:text-white"
              >
                รู้จักตลาดของเรา
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/75">
              <span className="inline-flex items-center gap-2">
                <BadgeCheck size={17} className="text-[#d9e9be]" />
                ร้านค้าที่ผ่านการอนุมัติ
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin size={17} className="text-[#d9e9be]" />
                ค้นหาตามจังหวัดได้
              </span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-white/[0.04] ring-1 ring-white/10" />
            <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
              <div className="col-span-2 flex min-h-48 flex-col justify-between overflow-hidden rounded-[1.75rem] bg-[#dce9cc] p-5 text-forest-950 sm:min-h-56 sm:p-7">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/70">
                  <Leaf size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-forest-800">สดจากแหล่งผลิต</p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                    เลือกดี กินดี ชุมชนเติบโต
                  </p>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute right-12 top-9 hidden h-28 w-28 rounded-full border-[1.5rem] border-forest-800/10 sm:block"
                />
              </div>
              <div className="flex min-h-28 flex-col justify-between rounded-[1.5rem] bg-white/10 p-4 ring-1 ring-white/10 sm:min-h-36 sm:p-5">
                <Sprout className="text-[#d9e9be]" size={22} aria-hidden="true" />
                <span className="text-sm font-semibold sm:text-base">เลือกผลผลิตตามฤดูกาล</span>
              </div>
              <div className="flex min-h-28 flex-col justify-between rounded-[1.5rem] bg-[#e8c98b] p-4 text-forest-950 sm:min-h-36 sm:p-5">
                <Truck size={22} aria-hidden="true" />
                <span className="text-sm font-semibold sm:text-base">ส่งตรงจากร้านเกษตรกร</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="mx-auto grid max-w-[82rem] gap-4 px-5 py-12 sm:grid-cols-3 sm:px-8 sm:py-16"
      >
        {[
          { number: '01', title: 'ค้นหาของที่ชอบ', detail: 'เลือกดูสินค้าตามประเภทหรือจังหวัด' },
          { number: '02', title: 'รู้จักคนปลูก', detail: 'เปิดดูหน้าร้านและข้อมูลแหล่งผลิต' },
          { number: '03', title: 'สั่งซื้ออย่างมั่นใจ', detail: 'รวมสินค้าและติดตามคำสั่งซื้อได้ในที่เดียว' },
        ].map((step) => (
          <article
            key={step.number}
            className="flex gap-4 border-t border-line pt-5 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0 first:sm:border-0 first:sm:pl-0"
          >
            <span className="text-sm font-extrabold tracking-wider text-forest-600">{step.number}</span>
            <div>
              <h2 className="font-bold text-forest-950">{step.title}</h2>
              <p className="mt-1 text-sm leading-6 text-muted">{step.detail}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-[82rem] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="page-heading__eyebrow">เลือกตามใจ</p>
              <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">
                หมวดหมู่สินค้า
              </h2>
              <p className="mt-2 text-sm text-muted">สำรวจผลผลิตและสินค้าเกษตรจากร้านค้าชุมชน</p>
            </div>
            <Link
              to="/products"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-forest-800 hover:text-forest-950"
            >
              ดูสินค้าทั้งหมด <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          {categories.isPending ? (
            <p role="status" className="mt-6 text-sm text-muted">
              กำลังโหลดหมวดหมู่…
            </p>
          ) : categories.isError ? (
            <p role="alert" className="mt-6 text-sm text-red-700">
              โหลดหมวดหมู่ไม่สำเร็จ
            </p>
          ) : categories.data.length === 0 ? (
            <p className="mt-6 text-sm text-muted">ยังไม่มีหมวดหมู่สินค้า</p>
          ) : (
            <div className="mt-6 flex flex-wrap gap-3">
              {categories.data.slice(0, 10).map((category, index) => (
                <Link
                  key={category.id}
                  to={`/products?categoryId=${encodeURIComponent(category.id)}`}
                  className={`inline-flex min-h-12 items-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-card ${index % 3 === 1 ? 'border-harvest-100 bg-harvest-50 text-forest-900' : 'border-forest-100 bg-forest-50 text-forest-900'}`}
                >
                  <Leaf size={16} aria-hidden="true" />
                  {category.name}
                  <ArrowRight size={14} aria-hidden="true" className="text-forest-600" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[82rem] px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="page-heading__eyebrow">จากร้านค้าของเรา</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-forest-950 sm:text-3xl">สินค้าแนะนำ</h2>
            <p className="mt-2 text-sm text-muted">รายการสินค้าจริงที่เปิดขายอยู่ในตลาด</p>
          </div>
          <Link
            to="/products"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-forest-800 hover:text-forest-950"
          >
            ไปหน้าสินค้า <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {products.isPending ? (
          <p role="status" className="mt-6 rounded-2xl bg-white p-6 text-center text-sm text-muted">
            กำลังโหลดสินค้า…
          </p>
        ) : products.isError ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <p role="alert">โหลดสินค้าแนะนำไม่สำเร็จ</p>
            <button
              type="button"
              onClick={() => void products.refetch()}
              disabled={products.isFetching}
              className="mt-2 font-semibold underline"
            >
              ลองอีกครั้ง
            </button>
          </div>
        ) : products.data.items.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-6 text-center text-muted">ยังไม่มีสินค้าที่เปิดขาย</p>
        ) : (
          <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {products.data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
