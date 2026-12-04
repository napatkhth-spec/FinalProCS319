import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
  type AddressInput,
} from '../features/addresses/address.service';
import { useNotificationStore } from '../stores/notification.store';
import type { Address } from '../types';
import { MapPin, Plus } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useInlineValidation } from '../hooks/useInlineValidation';
import { FieldError } from '../components/FieldError';
import { useAuthStore } from '../stores/auth.store';

const emptyAddress: AddressInput = {
  recipientName: '',
  phone: '',
  addressLine: '',
  subDistrict: '',
  district: '',
  province: '',
  postalCode: '',
  isDefault: false,
};

export function AddressesPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<AddressInput>(emptyAddress);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);
  const validation = useInlineValidation();
  const userId = useAuthStore((state) => state.user?.id);
  const addressQueryKey = ['addresses', userId];
  const addresses = useQuery({ queryKey: addressQueryKey, queryFn: listAddresses, enabled: Boolean(userId) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: addressQueryKey });
  const save = useMutation({
    mutationFn: () => (editingId ? updateAddress(editingId, form) : createAddress(form)),
    onSuccess: async () => {
      validation.clearValidation();
      setForm(emptyAddress);
      setEditingId(null);
      await refresh();
      useNotificationStore.getState().notify('success', 'บันทึกที่อยู่แล้ว', 'ข้อมูลที่อยู่ของคุณได้รับการบันทึกเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'บันทึกที่อยู่ไม่สำเร็จ', 'ตรวจสอบข้อมูลแล้วลองอีกครั้ง');
    },
  });
  const remove = useMutation({
    mutationFn: deleteAddress,
    onSuccess: async () => {
      setAddressToDelete(null);
      await refresh();
      useNotificationStore.getState().notify('success', 'ลบที่อยู่แล้ว', 'ลบที่อยู่จัดส่งเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'ลบที่อยู่ไม่สำเร็จ', 'ไม่สามารถลบที่อยู่นี้ได้ กรุณาลองอีกครั้ง');
    },
  });
  const makeDefault = useMutation({
    mutationFn: (address: Address) => updateAddress(address.id, { ...address, isDefault: true }),
    onSuccess: async () => {
      await refresh();
      useNotificationStore.getState().notify('success', 'เปลี่ยนที่อยู่เริ่มต้นแล้ว', 'ใช้ที่อยู่นี้สำหรับการสั่งซื้อครั้งถัดไป');
    },
    onError: () => useNotificationStore.getState().notify('error', 'เปลี่ยนที่อยู่ไม่สำเร็จ', 'กรุณาลองอีกครั้ง'),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    if (!validation.validateForm(event.currentTarget)) return;
    save.mutate();
  }
  function beginEdit(address: AddressInput & { id: string }) {
    validation.clearValidation();
    setEditingId(address.id);
    const { id: _id, ...fields } = address;
    setForm(fields);
  }

  return (
    <section className="page-shell">
      <PageHeader eyebrow="ข้อมูลการจัดส่ง" title="ที่อยู่ของฉัน" description="จัดการสถานที่รับสินค้าและเลือกที่อยู่เริ่มต้น" />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(19rem,0.9fr)]">
        <div>
          {addresses.isPending ? (
            <p role="status" className="mt-5">
              กำลังโหลดที่อยู่…
            </p>
          ) : addresses.isError ? (
            <div className="surface border-red-200 bg-red-50 p-4">
              <p role="alert" className="text-red-700">
                โหลดที่อยู่ไม่สำเร็จ
              </p>
              <button
                type="button"
                onClick={() => void addresses.refetch()}
                disabled={addresses.isFetching}
                className="mt-2 min-h-11 rounded-lg px-3 text-sm font-medium text-green-800 underline disabled:opacity-50"
              >
                {addresses.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
              </button>
            </div>
          ) : addresses.data.length === 0 ? (
            <div className="surface flex flex-col items-center px-6 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-800">
                <MapPin size={25} />
              </span>
              <p className="mt-4 font-semibold text-forest-950">ยังไม่มีที่อยู่จัดส่ง</p>
              <p className="mt-1 text-sm text-muted">เพิ่มที่อยู่ทางด้านข้างเพื่อเริ่มสั่งซื้อสินค้า</p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {addresses.data.map((address) => (
                <article key={address.id} className="surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <strong>{address.recipientName}</strong> · {address.phone}
                      {address.isDefault && <span className="ml-2 text-xs text-green-800">ค่าเริ่มต้น</span>}
                      <p className="mt-1 text-sm text-stone-600">
                        {address.addressLine} แขวง/ตำบล {address.subDistrict} เขต/อำเภอ {address.district}{' '}
                        {address.province} {address.postalCode}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!address.isDefault && (
                        <button
                          type="button"
                          disabled={makeDefault.isPending}
                          onClick={() => makeDefault.mutate(address)}
                          className="button-secondary min-h-10 px-3 text-sm disabled:opacity-50"
                        >
                          ตั้งเป็นค่าเริ่มต้น
                        </button>
                      )}
                      <button
                        onClick={() => beginEdit(address)}
                        className="button-secondary min-h-10 px-3 text-sm"
                      >
                        แก้ไข
                      </button>
                      <button
                        disabled={remove.isPending}
                        onClick={() => setAddressToDelete(address)}
                        className="button-quiet min-h-10 px-3 text-sm text-red-700 hover:bg-red-50"
                      >
                        ลบ
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <form
          noValidate
          onSubmit={submit}
          className="surface grid gap-4 p-5 sm:grid-cols-2 lg:sticky lg:top-28"
        >
          <h2 className="sm:col-span-2 text-xl font-bold text-forest-950">
            {editingId ? 'แก้ไขที่อยู่' : 'เพิ่มที่อยู่ใหม่'}
          </h2>
          {(
            [
              ['recipientName', 'ชื่อผู้รับ'],
              ['phone', 'เบอร์โทรศัพท์'],
              ['addressLine', 'บ้านเลขที่ / ถนน'],
              ['subDistrict', 'แขวง / ตำบล'],
              ['district', 'เขต / อำเภอ'],
              ['province', 'จังหวัด'],
              ['postalCode', 'รหัสไปรษณีย์'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="text-sm">
              {label}
              <input
                required
                maxLength={key === 'addressLine' ? 300 : 120}
                inputMode={key === 'postalCode' || key === 'phone' ? 'numeric' : undefined}
                pattern={key === 'postalCode' ? '[0-9]{5}' : key === 'phone' ? '[0-9+() -]{9,20}' : undefined}
                title={key === 'postalCode' ? 'กรุณากรอกรหัสไปรษณีย์ 5 หลัก' : undefined}
                value={form[key]}
                onChange={(event) => {
                  setForm((current) => ({ ...current, [key]: event.target.value }));
                  validation.handleChange(event);
                }}
                className="field-control mt-1"
                {...validation.fieldProps(key, label)}
              />
              <FieldError id={validation.errorId(key)} message={validation.errors[key]} />
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isDefault ?? false}
              onChange={(event) => setForm((current) => ({ ...current, isDefault: event.target.checked }))}
            />
            ตั้งเป็นที่อยู่เริ่มต้น
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button disabled={save.isPending} className="button-primary sm:col-span-2 disabled:opacity-50">
              {save.isPending ? (
                'กำลังบันทึก…'
              ) : (
                <>
                  <Plus size={17} />
                  {editingId ? 'บันทึกการแก้ไข' : 'เพิ่มที่อยู่'}
                </>
              )}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  validation.clearValidation();
                  setEditingId(null);
                  setForm(emptyAddress);
                }}
                className="button-secondary sm:col-span-2"
              >
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      </div>
      {addressToDelete && (
        <ConfirmationModal
          title="ยืนยันลบที่อยู่"
          description={`ต้องการลบที่อยู่ของ ${addressToDelete.recipientName} ที่ ${addressToDelete.addressLine}, ${addressToDelete.district}, ${addressToDelete.province} ใช่หรือไม่?`}
          confirmLabel="ยืนยันลบ"
          pendingLabel="กำลังลบ…"
          isPending={remove.isPending}
          onCancel={() => setAddressToDelete(null)}
          onConfirm={() => remove.mutate(addressToDelete.id)}
        />
      )}
    </section>
  );
}
