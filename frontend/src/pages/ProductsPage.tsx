import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { listCategories } from '../features/categories/category.service';
import { ProductCard } from '../features/products/ProductCard';
import { listProducts } from '../features/products/product.service';
import { THAI_PROVINCES } from '../constants/thai-provinces';
import { PageHeader } from '../components/PageHeader';
import { useSearchParams } from 'react-router';

const PRODUCT_PAGE_SIZE = 24;

export function ProductsPage() {
  const [searchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState(() => searchParams.get('categoryId') ?? '');
  const [province, setProvince] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  const categories = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const products = useQuery({
    queryKey: [
      'products',
      {
        search: debouncedSearch || undefined,
        categoryId: categoryId || undefined,
        province: province || undefined,
        page,
        pageSize: PRODUCT_PAGE_SIZE,
      },
    ],
    queryFn: () =>
      listProducts({
        search: debouncedSearch || undefined,
        categoryId: categoryId || undefined,
        province: province || undefined,
        page,
        pageSize: PRODUCT_PAGE_SIZE,
      }),
  });

  const selectedCategory = categories.data?.find((category) => category.id === categoryId);
  const total = products.data?.pagination.total ?? 0;
  const pageSize = products.data?.pagination.pageSize ?? PRODUCT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const isDebouncingSearch = searchInput.trim() !== debouncedSearch;
  const isBusy = products.isFetching || isDebouncingSearch;
  const hasActiveFilters = Boolean(searchInput.trim() || categoryId || province);

  useEffect(() => {
    if (products.data && products.data.pagination.page === page && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, products.data, totalPages]);

  function updateSearch(value: string) {
    setSearchInput(value);
    setPage(1);
  }

  function updateCategory(value: string) {
    setCategoryId(value);
    setPage(1);
  }

  function updateProvince(value: string) {
    setProvince(value);
    setPage(1);
  }

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryId('');
    setProvince('');
    setPage(1);
  }

  return (
    <section className="page-shell">
      <PageHeader
        eyebrow="ตลาดเกษตรจากชุมชน"
        title="เลือกของดีจากสวน"
        description="ค้นหาผลผลิตและสินค้าท้องถิ่นตามหมวดหมู่หรือจังหวัดร้านค้า"
        aside={
          !products.isError && !isDebouncingSearch ? (
            <span
              className="rounded-full bg-forest-50 px-3.5 py-2 text-sm font-bold text-forest-900"
              aria-live="polite"
            >
              {total.toLocaleString('th-TH')} รายการ
            </span>
          ) : undefined
        }
      />

      <div className="surface p-4 sm:p-6">
        <div className="grid min-w-0 gap-3 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <label htmlFor="product-search" className="mb-1.5 block text-sm font-medium text-stone-700">
              ค้นหาสินค้า
            </label>
            <div className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl border border-line bg-canvas px-3 transition focus-within:border-forest-600 focus-within:ring-2 focus-within:ring-forest-600/20">
              <Search size={18} aria-hidden="true" className="shrink-0 text-stone-500" />
              <input
                id="product-search"
                type="text"
                inputMode="search"
                value={searchInput}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="ชื่อสินค้า เช่น มะม่วง หรือ rice"
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-stone-400"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => updateSearch('')}
                  aria-label="ล้างคำค้นหา"
                  className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-green-700"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <label htmlFor="product-category" className="mb-1.5 block text-sm font-medium text-stone-700">
              หมวดหมู่
            </label>
            <select
              id="product-category"
              value={categoryId}
              onChange={(event) => updateCategory(event.target.value)}
              className="field-control min-w-0 text-sm"
            >
              <option value="">ทุกหมวดหมู่</option>
              {categories.data?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="product-province" className="mb-1.5 block text-sm font-medium text-stone-700">
              จังหวัดร้านค้า
            </label>
            <select
              id="product-province"
              value={province}
              onChange={(event) => updateProvince(event.target.value)}
              className="field-control min-w-0 text-sm"
            >
              <option value="">ทุกจังหวัด</option>
              {THAI_PROVINCES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
            <span className="mr-1 text-xs font-medium text-stone-500">ตัวกรองที่เลือก</span>
            {searchInput.trim() && (
              <button
                type="button"
                onClick={() => updateSearch('')}
                className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-green-50 px-3 text-xs font-medium text-green-900 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                <span className="truncate">คำค้น: {searchInput.trim()}</span>
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {selectedCategory && (
              <button
                type="button"
                onClick={() => updateCategory('')}
                className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-green-50 px-3 text-xs font-medium text-green-900 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                <span className="truncate">{selectedCategory.name}</span>
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {province && (
              <button
                type="button"
                onClick={() => updateProvince('')}
                className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full bg-green-50 px-3 text-xs font-medium text-green-900 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                <span className="truncate">จังหวัด{province}</span>
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-9 rounded-lg px-3 text-xs font-medium text-stone-600 underline underline-offset-2 hover:text-green-900 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            )}
          </div>
        )}
      </div>

      {categories.isError && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-red-700" role="alert">
          <span>โหลดหมวดหมู่ไม่สำเร็จ</span>
          <button
            type="button"
            onClick={() => void categories.refetch()}
            disabled={categories.isFetching}
            className="min-h-9 rounded-lg px-2 underline disabled:opacity-60"
          >
            ลองอีกครั้ง
          </button>
        </div>
      )}

      {products.isPending || isDebouncingSearch ? (
        <p role="status" className="mt-8 rounded-xl bg-white p-6 text-center text-stone-600">
          {isDebouncingSearch ? 'กำลังค้นหา…' : 'กำลังโหลดสินค้า…'}
        </p>
      ) : products.isError ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p role="alert" className="text-red-800">
            โหลดสินค้าไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง
          </p>
          <button
            type="button"
            onClick={() => void products.refetch()}
            disabled={products.isFetching}
            className="mt-3 min-h-11 rounded-lg bg-green-800 px-4 py-2 font-medium text-white transition hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:cursor-wait disabled:opacity-60"
          >
            {products.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
          </button>
        </div>
      ) : products.data.items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-stone-200 bg-white px-5 py-12 text-center">
          <p className="text-lg font-semibold text-stone-800">ไม่พบสินค้าที่ตรงกับการค้นหา</p>
          <p className="mt-2 text-sm text-stone-600">
            {province ? `ไม่พบสินค้าในจังหวัด${province} ตามตัวกรองปัจจุบัน` : 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-11 rounded-lg border border-green-800 px-4 py-2 font-medium text-green-900 transition hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {products.data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <nav
            aria-label="แบ่งหน้ารายการสินค้า"
            className="surface mt-8 flex flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-5"
          >
            <p className="text-sm text-stone-600" aria-live="polite">
              หน้า {page} จาก {totalPages} · ทั้งหมด {total.toLocaleString('th-TH')} รายการ
            </p>
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                disabled={page <= 1 || isBusy}
                className="button-secondary min-h-11 flex-1 sm:flex-none"
              >
                <ChevronLeft size={18} aria-hidden="true" />
                ก่อนหน้า
              </button>
              <button
                type="button"
                onClick={() => setPage((currentPage) => Math.min(totalPages, currentPage + 1))}
                disabled={page >= totalPages || isBusy}
                className="button-secondary min-h-11 flex-1 sm:flex-none"
              >
                ถัดไป
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </nav>
        </>
      )}
    </section>
  );
}
