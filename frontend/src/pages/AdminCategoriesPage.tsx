import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../features/categories/category.service';
import type { Category } from '../types';
import { useNotificationStore } from '../stores/notification.store';
import { PageHeader } from '../components/PageHeader';
import { useInlineValidation } from '../hooks/useInlineValidation';
import { FieldError } from '../components/FieldError';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [editing, setEditing] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const validation = useInlineValidation();
  const categories = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['categories'] });
  const save = useMutation({
    mutationFn: () =>
      editing
        ? updateCategory(editing.id, { name, description: description || null, parentId: parentId || null })
        : createCategory({ name, description: description || null, parentId: parentId || null }),
    onSuccess: async () => {
      validation.clearValidation();
      setName('');
      setDescription('');
      setParentId('');
      setEditing(null);
      await refresh();
      useNotificationStore.getState().notify('success', 'บันทึกหมวดหมู่แล้ว', 'ข้อมูลหมวดหมู่ได้รับการบันทึกเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'บันทึกหมวดหมู่ไม่สำเร็จ', 'ตรวจสอบข้อมูลแล้วลองอีกครั้ง');
    },
  });
  const remove = useMutation({
    mutationFn: deleteCategory,
    onSuccess: async () => {
      setCategoryToDelete(null);
      await refresh();
      useNotificationStore.getState().notify('success', 'ลบหมวดหมู่แล้ว', 'ลบหมวดหมู่เรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'ลบหมวดหมู่ไม่สำเร็จ', 'ไม่สามารถลบหมวดหมู่นี้ได้ กรุณาลองอีกครั้ง');
    },
  });
  function edit(category: Category) {
    validation.clearValidation();
    setEditing(category);
    setName(category.name);
    setDescription(category.description ?? '');
    setParentId(category.parentId ?? '');
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    if (!validation.validateForm(event.currentTarget)) return;
    save.mutate();
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-6 sm:px-5 sm:py-10">
      <PageHeader
        eyebrow="จัดการแค็ตตาล็อก"
        title="หมวดหมู่สินค้า"
        description="จัดระเบียบสินค้าที่ผู้ซื้อเลือกดูใน Marketplace"
        aside={
          categories.isSuccess ? (
            <span className="rounded-full bg-forest-50 px-3 py-1.5 text-sm font-bold text-forest-900">
              {categories.data.length.toLocaleString('th-TH')} หมวดหมู่
            </span>
          ) : undefined
        }
      />
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(19rem,0.8fr)]">
        <div>
          {categories.isPending ? (
            <p role="status" className="mt-5">
              กำลังโหลดหมวดหมู่…
            </p>
          ) : categories.isError ? (
            <div className="mt-5">
              <p role="alert" className="text-red-700">
                โหลดหมวดหมู่ไม่สำเร็จ
              </p>
              <button
                type="button"
                onClick={() => void categories.refetch()}
                disabled={categories.isFetching}
                className="mt-2 min-h-11 rounded-lg px-3 text-sm font-medium text-green-800 underline disabled:opacity-50"
              >
                {categories.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
              </button>
            </div>
          ) : categories.data.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-stone-600">
              ยังไม่มีหมวดหมู่ เพิ่มหมวดหมู่แรกได้จากแบบฟอร์มด้านล่าง
            </div>
          ) : (
            <div className="mt-5 divide-y rounded-xl border bg-white">
              {categories.data.map((category) => (
                <div key={category.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <strong>{category.name}</strong>
                    {category.parent && (
                      <span className="ml-2 text-sm text-stone-500">ภายใต้ {category.parent.name}</span>
                    )}
                    <p className="text-sm text-stone-600">
                      {category.description || 'ไม่มีรายละเอียด'} · {category._count?.products ?? 0} สินค้า ·{' '}
                      {category._count?.children ?? 0} หมวดย่อย
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => edit(category)}
                      className="min-h-10 rounded-md px-3 text-sm font-medium text-green-800 underline"
                    >
                      แก้ไข
                    </button>
                    <button
                      disabled={
                        remove.isPending ||
                        (category._count?.products ?? 0) > 0 ||
                        (category._count?.children ?? 0) > 0
                      }
                      onClick={() => setCategoryToDelete(category)}
                      title={
                        (category._count?.products ?? 0) > 0 || (category._count?.children ?? 0) > 0
                          ? 'ย้ายสินค้าหรือหมวดย่อยออกก่อนลบหมวดหมู่นี้'
                          : undefined
                      }
                      className="min-h-10 rounded-md px-3 text-sm font-medium text-red-700 underline disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {(category._count?.products ?? 0) > 0 || (category._count?.children ?? 0) > 0
                        ? 'มีข้อมูลอ้างอิง'
                        : 'ลบ'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <form
          noValidate
          onSubmit={submit}
          className="surface grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:sticky lg:top-8"
        >
          <h2 className="sm:col-span-2 text-xl font-semibold">{editing ? 'แก้ไขหมวดหมู่' : 'เพิ่มหมวดหมู่'}</h2>
          <label className="text-sm">
            ชื่อ
            <input
              required
              maxLength={120}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                validation.handleChange(event);
              }}
              className="field-control mt-1"
              {...validation.fieldProps('name', 'ชื่อหมวดหมู่')}
            />
            <FieldError id={validation.errorId('name')} message={validation.errors.name} />
          </label>
          <label className="text-sm">
            หมวดหมู่หลัก
            <select
              value={parentId}
              onChange={(event) => setParentId(event.target.value)}
              className="field-control mt-1"
            >
              <option value="">ไม่มี (หมวดหมู่หลัก)</option>
              {categories.data
                ?.filter((category) => category.id !== editing?.id)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="text-sm sm:col-span-2">
            รายละเอียด
            <textarea
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="field-control mt-1"
            />
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button disabled={save.isPending} className="button-primary disabled:opacity-50">
              {save.isPending ? 'กำลังบันทึก…' : editing ? 'บันทึก' : 'เพิ่มหมวดหมู่'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  validation.clearValidation();
                  setEditing(null);
                  setName('');
                  setDescription('');
                  setParentId('');
                }}
                className="button-secondary"
              >
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      </div>
      {categoryToDelete && (
        <ConfirmationModal
          title="ยืนยันลบหมวดหมู่"
          description={`ต้องการลบหมวดหมู่ “${categoryToDelete.name}” ใช่หรือไม่? การลบอาจไม่สำเร็จหากหมวดหมู่นี้ยังมีสินค้า หรือมีหมวดย่อยอยู่`}
          confirmLabel="ยืนยันลบ"
          pendingLabel="กำลังลบ…"
          isPending={remove.isPending}
          onCancel={() => setCategoryToDelete(null)}
          onConfirm={() => remove.mutate(categoryToDelete.id)}
        />
      )}
    </section>
  );
}
