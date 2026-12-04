import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StatusBadge } from '../components/StatusBadge';
import { approveFarmer, listPendingFarmers } from '../features/farmers/farmer.service';
import { useNotificationStore } from '../stores/notification.store';
import { PageHeader } from '../components/PageHeader';
import { useAuthStore } from '../stores/auth.store';

export function AdminFarmerApprovalsPage() {
  const queryClient = useQueryClient();
  const adminId = useAuthStore((state) => state.user?.id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [applicationToApprove, setApplicationToApprove] = useState<{
    id: string;
    shopName: string;
  } | null>(null);
  const applications = useQuery({
    queryKey: ['admin', adminId, 'farmer-approvals'],
    queryFn: listPendingFarmers,
    enabled: Boolean(adminId),
  });
  const approval = useMutation({
    mutationFn: approveFarmer,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', adminId, 'farmer-approvals'] }),
        queryClient.invalidateQueries({ queryKey: ['farmer-profile'] }),
      ]);
      setSelectedId(null);
      setApplicationToApprove(null);
      useNotificationStore.getState().notify('success', 'อนุมัติร้านค้าแล้ว', 'ร้านค้าได้รับการอนุมัติเรียบร้อย');
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'อนุมัติร้านค้าไม่สำเร็จ', 'ไม่สามารถอนุมัติร้านค้านี้ได้ กรุณาลองอีกครั้ง');
    },
  });

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="ตรวจสอบผู้ขาย"
        title="คำขอเปิดร้านค้า"
        description="ตรวจสอบข้อมูลร้านก่อนอนุมัติให้เริ่มลงขายสินค้า"
        aside={
          applications.isSuccess ? (
            <span className="rounded-full bg-harvest-50 px-3 py-1.5 text-sm font-bold text-amber-900">
              {applications.data.length.toLocaleString('th-TH')} รายการรอตรวจสอบ
            </span>
          ) : undefined
        }
      />
      {applications.isPending ? (
        <p role="status" className="mt-5">
          กำลังโหลดคำขอ…
        </p>
      ) : applications.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p role="alert" className="text-red-700">
            โหลดคำขอไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง
          </p>
          <button
            type="button"
            disabled={applications.isFetching}
            onClick={() => void applications.refetch()}
            className="mt-2 min-h-10 rounded-md px-2 font-medium text-green-900 underline disabled:opacity-50"
          >
            {applications.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
          </button>
        </div>
      ) : applications.data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <p className="text-lg font-semibold text-stone-800">ไม่มีคำขอที่รออนุมัติ</p>
          <p className="mt-1 text-sm text-stone-600">คำขอร้านค้าใหม่จะแสดงที่หน้านี้</p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {applications.data.map((application) => (
            <article key={application.id} className="surface p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{application.shopName}</h2>
                  <p className="mt-1 text-stone-700">Farmer: {application.user.fullName}</p>
                  <p className="mt-1 text-sm text-stone-500">
                    ส่งคำขอ {new Date(application.createdAt).toLocaleString('th-TH')}
                  </p>
                  <div className="mt-2">
                    <StatusBadge kind="farmer" status={application.verificationStatus} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(selectedId === application.id ? null : application.id)}
                    className="button-secondary min-h-11"
                  >
                    {selectedId === application.id ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียด'}
                  </button>
                  <button
                    type="button"
                    disabled={approval.isPending}
                    onClick={() =>
                      setApplicationToApprove({ id: application.id, shopName: application.shopName })
                    }
                    className="button-primary min-h-11 disabled:opacity-50"
                  >
                    {approval.isPending && approval.variables === application.id ? 'กำลังอนุมัติ…' : 'อนุมัติ'}
                  </button>
                </div>
              </div>
              {selectedId === application.id && (
                <dl className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-stone-500">ชื่อ Farmer</dt>
                    <dd>{application.user.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-stone-500">ชื่อร้าน</dt>
                    <dd>{application.shopName}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-stone-500">ที่อยู่ฟาร์ม</dt>
                    <dd>{application.farmAddress || 'ไม่ได้ระบุ'}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-stone-500">รายละเอียดร้าน</dt>
                    <dd className="whitespace-pre-wrap">{application.description || 'ไม่ได้ระบุ'}</dd>
                  </div>
                </dl>
              )}
            </article>
          ))}
        </div>
      )}
      {applicationToApprove && (
        <ConfirmationModal
          title="ยืนยันอนุมัติร้านค้า"
          description={`ต้องการอนุมัติร้าน “${applicationToApprove.shopName}” ใช่หรือไม่?`}
          confirmLabel="ยืนยันอนุมัติ"
          pendingLabel="กำลังอนุมัติ…"
          isPending={approval.isPending}
          intent="primary"
          onCancel={() => setApplicationToApprove(null)}
          onConfirm={() => approval.mutate(applicationToApprove.id)}
        />
      )}
    </section>
  );
}
