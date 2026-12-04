import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { openShop } from '../features/auth/auth.service';
import { listCategories } from '../features/categories/category.service';
import { getMyFarmerProfile, updateMyFarmerProfile } from '../features/farmers/farmer.service';
import {
  archiveProduct,
  createProduct,
  deleteProduct,
  deleteProductImage,
  listMyProducts,
  productImageUrl,
  setPrimaryProductImage,
  updateProduct,
  uploadProductImages,
  type ProductInput,
} from '../features/products/product.service';
import { getProductMenuActions, getProductMenuActionLabel } from '../features/products/product-menu-actions';
import { useAuthStore } from '../stores/auth.store';
import type { FarmerProfile, Product } from '../types';
import { THAI_PROVINCES } from '../constants/thai-provinces';
import { isValidThaiNationalId } from '../features/farmers/farmer-validation';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { StatusBadge } from '../components/StatusBadge';
import { useNotificationStore } from '../stores/notification.store';
import { PageHeader } from '../components/PageHeader';
import { FieldError } from '../components/FieldError';
import { useInlineValidation } from '../hooks/useInlineValidation';
import { Archive, MoreVertical, Pencil, RotateCcw, Trash2 } from 'lucide-react';

const blankProduct: ProductInput = {
  categoryId: '',
  name: '',
  description: '',
  price: 0.01,
  stock: 0,
  unit: 'กิโลกรัม',
  sku: '',
};
const maxImageSize = 5 * 1024 * 1024;
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface PendingProductImage {
  file: File;
  preview: string;
  isPrimary: boolean;
}

export function FarmerDashboardPage() {
  const validation = useInlineValidation();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);
  const isFarmer = user?.roles.includes('FARMER') ?? false;
  const farmerProfileId = user?.farmerProfile?.id;
  const profileQuery = useQuery({
    queryKey: ['farmer-profile', user?.id],
    queryFn: getMyFarmerProfile,
    enabled: isFarmer,
  });
  const productsQuery = useQuery({
    queryKey: ['my-products', farmerProfileId],
    queryFn: listMyProducts,
    enabled: isFarmer,
  });
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: listCategories });
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [farmAddress, setFarmAddress] = useState('');
  const [shopProvince, setShopProvince] = useState('');
  const [productForm, setProductForm] = useState<ProductInput>(blankProduct);
  const [productPriceValue, setProductPriceValue] = useState(String(blankProduct.price));
  const [productStockValue, setProductStockValue] = useState(String(blankProduct.stock));
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pendingImages, setPendingImages] = useState<PendingProductImage[]>([]);
  const [imageError, setImageError] = useState('');
  const [imageToDelete, setImageToDelete] = useState<{
    productId: string;
    imageId: string;
    productName: string;
  } | null>(null);
  const pendingImagesRef = useRef<PendingProductImage[]>([]);
  const deleteProductSubmittingRef = useRef(false);
  const nationalIdInputRef = useRef<HTMLInputElement>(null);
  const productFormRef = useRef<HTMLDetailsElement>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [productToArchive, setProductToArchive] = useState<Product | null>(null);
  const [openProductMenuId, setOpenProductMenuId] = useState<string | null>(null);
  const productMenuRef = useRef<HTMLDivElement>(null);
  const [showArchivedProducts, setShowArchivedProducts] = useState(false);
  useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);
  useEffect(() => {
    if (!openProductMenuId) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!productMenuRef.current?.contains(event.target as Node)) setOpenProductMenuId(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenProductMenuId(null);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openProductMenuId]);
  useEffect(() => () => pendingImagesRef.current.forEach(({ preview }) => URL.revokeObjectURL(preview)), []);
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-products', farmerProfileId] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
    ]);
  };
  const openMutation = useMutation({
    mutationFn: () => openShop(shopName, shopProvince, shopPhone, nationalId, shopDescription, farmAddress),
    onSuccess: async (result) => {
      validation.clearValidation();
      if (user && accessToken)
        setSession({ ...user, roles: result.roles, farmerProfile: result.farmerProfile }, accessToken);
      await queryClient.invalidateQueries({ queryKey: ['farmer-profile', user?.id] });
      useNotificationStore.getState().notify('success', 'ส่งคำขอเปิดร้านแล้ว', 'ระบบได้รับข้อมูลร้านของคุณแล้ว');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'เปิดร้านไม่สำเร็จ', 'ตรวจสอบข้อมูลแล้วลองส่งคำขออีกครั้ง');
    },
  });
  const profileMutation = useMutation({
    mutationFn: (profile: FarmerProfile) =>
      updateMyFarmerProfile({
        shopName: profile.shopName,
        description: profile.description ?? undefined,
        farmAddress: profile.farmAddress ?? undefined,
        province: profile.province ?? undefined,
        profileImage: profile.profileImage ?? undefined,
      }),
    onSuccess: async () => {
      validation.clearValidation();
      await queryClient.invalidateQueries({ queryKey: ['farmer-profile', user?.id] });
      useNotificationStore.getState().notify('success', 'บันทึกข้อมูลร้านแล้ว', 'ข้อมูลร้านได้รับการอัปเดต');
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'บันทึกข้อมูลร้านไม่สำเร็จ', 'ไม่สามารถบันทึกข้อมูลร้านได้ กรุณาลองอีกครั้ง');
    },
  });
  const productMutation = useMutation({
    mutationFn: async () => {
      let saved: Product;
      if (editingProductId) saved = await updateProduct(editingProductId, productForm);
      else {
        saved = await createProduct(productForm);
        setEditingProductId(saved.id);
      }
      if (pendingImages.length > 0) {
        const primaryIndex = pendingImages.findIndex(({ isPrimary }) => isPrimary);
        await uploadProductImages(
          saved.id,
          pendingImages.map(({ file }) => file),
          primaryIndex >= 0 ? primaryIndex : undefined,
        );
      }
      return saved;
    },
    onSuccess: async () => {
      validation.clearValidation();
      pendingImages.forEach(({ preview }) => URL.revokeObjectURL(preview));
      setPendingImages([]);
      setImageError('');
      setEditingProductId(null);
      setProductForm(blankProduct);
      setProductPriceValue(String(blankProduct.price));
      setProductStockValue(String(blankProduct.stock));
      if (productFormRef.current) productFormRef.current.open = false;
      await refresh();
      useNotificationStore.getState().notify('success', 'บันทึกสินค้าแล้ว', 'ข้อมูลสินค้าและรูปภาพได้รับการบันทึก');
    },
    onError: async () => {
      await refresh();
      useNotificationStore
        .getState()
        .notify('error', 'บันทึกสินค้าไม่สำเร็จ', 'ไม่สามารถบันทึกสินค้าและรูปภาพได้ กรุณาลองอีกครั้ง');
    },
  });
  const archiveProductMutation = useMutation({
    mutationFn: archiveProduct,
    onSuccess: async (_result, archivedProductId) => {
      setProductToArchive(null);
      queryClient.setQueryData<Product[]>(['my-products', farmerProfileId], (current) =>
        current?.map((product) =>
          product.id === archivedProductId ? { ...product, status: 'INACTIVE' } : product,
        ),
      );
      await refresh();
      useNotificationStore
        .getState()
        .notify('success', 'เก็บสินค้าเข้าคลังแล้ว', 'ซ่อนสินค้าจากหน้าร้านแล้ว และสามารถนำกลับมาขายได้');
    },
    onError: () => {
      useNotificationStore
        .getState()
        .notify('error', 'เก็บสินค้าเข้าคลังไม่สำเร็จ', 'ไม่สามารถเปลี่ยนสถานะสินค้าได้ กรุณาลองอีกครั้ง');
    },
  });
  const deleteProductMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: async (_result, deletedProductId) => {
      setProductToDelete(null);
      queryClient.setQueryData<Product[]>(['my-products', farmerProfileId], (current) =>
        current?.filter((product) => product.id !== deletedProductId),
      );
      await refresh();
      useNotificationStore.getState().notify('success', 'ลบสินค้าถาวรแล้ว', 'นำสินค้าและรูปภาพออกจากระบบเรียบร้อย');
    },
    onError: (error) => {
      const response = isAxiosError<{ code?: string; message?: string }>(error)
        ? error.response?.data
        : undefined;
      const safeDeleteCodes = new Set(['PRODUCT_HAS_HISTORY', 'PRODUCT_IN_CART', 'PRODUCT_CHANGED']);
      const message =
        response?.code && safeDeleteCodes.has(response.code) && response.message
          ? response.message
          : 'ไม่สามารถลบสินค้าได้ กรุณาลองอีกครั้ง';
      useNotificationStore.getState().notify('error', 'ลบสินค้าไม่สำเร็จ', message);
    },
    onSettled: () => {
      deleteProductSubmittingRef.current = false;
    },
  });
  const restoreProductMutation = useMutation({
    mutationFn: (id: string) => updateProduct(id, { status: 'ACTIVE' }),
    onSuccess: async (updatedProduct) => {
      queryClient.setQueryData<Product[]>(['my-products', farmerProfileId], (current) =>
        current?.map((product) => (product.id === updatedProduct.id ? updatedProduct : product)),
      );
      await refresh();
      useNotificationStore.getState().notify('success', 'นำสินค้ากลับมาขายแล้ว', 'สินค้าแสดงบนหน้าร้านอีกครั้ง');
    },
    onError: () => useNotificationStore.getState().notify('error', 'กู้คืนสินค้าไม่สำเร็จ', 'กรุณาลองอีกครั้ง'),
  });
  const primaryImageMutation = useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      setPrimaryProductImage(productId, imageId),
    onSuccess: async () => {
      await refresh();
      useNotificationStore.getState().notify('success', 'ตั้งรูปหลักแล้ว', 'อัปเดตรูปหลักของสินค้าเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'ตั้งรูปหลักไม่สำเร็จ', 'ไม่สามารถอัปเดตรูปหลักได้ กรุณาลองอีกครั้ง');
    },
  });
  const deleteImageMutation = useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      deleteProductImage(productId, imageId),
    onSuccess: async () => {
      setImageToDelete(null);
      await refresh();
      useNotificationStore.getState().notify('success', 'ลบรูปภาพแล้ว', 'ลบรูปสินค้าจากร้านเรียบร้อย');
    },
    onError: () => {
      useNotificationStore.getState().notify('error', 'ลบรูปภาพไม่สำเร็จ', 'ไม่สามารถลบรูปสินค้านี้ได้ กรุณาลองอีกครั้ง');
    },
  });
  const editingProduct = productsQuery.data?.find((product) => product.id === editingProductId);
  const displayedProducts = (productsQuery.data ?? []).filter((product) =>
    showArchivedProducts ? product.status === 'INACTIVE' : product.status !== 'INACTIVE',
  );

  function editProduct(product: Product) {
    validation.clearValidation();
    setEditingProductId(product.id);
    pendingImages.forEach(({ preview }) => URL.revokeObjectURL(preview));
    setPendingImages([]);
    setImageError('');
    setProductForm({
      categoryId: product.categoryId,
      name: product.name,
      description: product.description ?? '',
      price: Number(product.price),
      stock: product.stock,
      unit: product.unit,
      sku: product.sku ?? '',
    });
    setProductPriceValue(String(Number(product.price)));
    setProductStockValue(String(product.stock));
    if (productFormRef.current) {
      productFormRef.current.open = true;
      productFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  function startNewProduct() {
    validation.clearValidation();
    setEditingProductId(null);
    setProductForm(blankProduct);
    setProductPriceValue(String(blankProduct.price));
    setProductStockValue(String(blankProduct.stock));
    setImageError('');
    if (productFormRef.current) {
      productFormRef.current.open = true;
      productFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  function submitProduct(event: FormEvent) {
    event.preventDefault();
    if (productMutation.isPending) return;
    if (!validation.validateForm(event.currentTarget as HTMLFormElement)) return;
    productMutation.mutate();
  }
  function confirmProductDelete() {
    if (!productToDelete || deleteProductSubmittingRef.current || deleteProductMutation.isPending) return;
    deleteProductSubmittingRef.current = true;
    deleteProductMutation.mutate(productToDelete.id);
  }
  function confirmProductArchive() {
    if (!productToArchive || archiveProductMutation.isPending) return;
    archiveProductMutation.mutate(productToArchive.id);
  }
  function submitShopApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (openMutation.isPending) return;
    const nationalIdInput = nationalIdInputRef.current;
    if (!nationalIdInput) return;
    nationalIdInput.setCustomValidity(
      nationalId && !isValidThaiNationalId(nationalId) ? 'กรุณากรอกเลขบัตรประชาชนให้ถูกต้อง' : '',
    );
    if (!validation.validateForm(event.currentTarget)) return;
    openMutation.mutate();
  }
  function selectProductImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    setImageError('');
    if (files.some((file) => !allowedImageTypes.has(file.type))) {
      setImageError('รองรับเฉพาะไฟล์ JPG, PNG และ WEBP');
      return;
    }
    if (files.some((file) => file.size > maxImageSize)) {
      setImageError('รูปภาพต้องมีขนาดไม่เกิน 5 MB ต่อไฟล์');
      return;
    }
    if (pendingImages.length + files.length > 8) {
      setImageError('เลือกได้ไม่เกิน 8 รูปต่อครั้ง');
      return;
    }
    const additions = files.map((file, index) => ({
      file,
      preview: URL.createObjectURL(file),
      isPrimary: !editingProductId && pendingImages.length === 0 && index === 0,
    }));
    setPendingImages((current) => [...current, ...additions]);
  }
  function removePendingImage(preview: string) {
    URL.revokeObjectURL(preview);
    setPendingImages((current) => current.filter((image) => image.preview !== preview));
  }

  return (
    <section className="page-shell">
      <PageHeader
        eyebrow="พื้นที่จัดการผู้ขาย"
        title="แดชบอร์ดร้านค้า"
        description="จัดการข้อมูลร้าน สินค้า และสถานะการเปิดขายจากจุดเดียว"
      />
      {!user ? (
        <p className="mt-4 text-amber-800">กรุณาเข้าสู่ระบบก่อนจัดการร้าน</p>
      ) : !isFarmer ? (
        <>
          <p className="mt-3 text-stone-600">เปิดร้านเพื่อเพิ่มบทบาทเกษตรกร โดยไม่ลบบทบาทผู้ซื้อ</p>
          <form
            noValidate
            className="surface mt-6 grid max-w-3xl gap-4 p-5 sm:grid-cols-2 sm:p-7"
            onSubmit={submitShopApplication}
          >
            <label className="block text-sm">
              ชื่อร้าน
              <input
                required
                {...validation.fieldProps('shopName', 'ชื่อร้าน')}
                maxLength={120}
                value={shopName}
                onChange={(event) => {
                  setShopName(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1"
              />
              <FieldError id={validation.errorId('shopName')} message={validation.errors.shopName} />
            </label>
            <label className="block text-sm">
              เบอร์โทรศัพท์ร้าน
              <input
                required
                {...validation.fieldProps('shopPhone', 'เบอร์โทรศัพท์ร้าน')}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                pattern="0[0-9]{8,9}"
                title="กรอกเบอร์โทรศัพท์ไทย 9–10 หลัก โดยขึ้นต้นด้วย 0"
                value={shopPhone}
                onChange={(event) => {
                  setShopPhone(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1"
              />
              <FieldError id={validation.errorId('shopPhone')} message={validation.errors.shopPhone} />
            </label>
            <label className="block text-sm">
              เลขบัตรประชาชน (ใช้ยืนยันตัวตนและจะถูกจัดเก็บแบบเข้ารหัส)
              <input
                required
                {...validation.fieldProps('nationalId', 'เลขบัตรประชาชน')}
                inputMode="numeric"
                autoComplete="off"
                minLength={13}
                maxLength={13}
                pattern="[0-9]{13}"
                data-error-pattern="กรุณากรอกเลขบัตรประชาชนให้ถูกต้อง"
                ref={nationalIdInputRef}
                value={nationalId}
                onChange={(event) => {
                  event.target.setCustomValidity(
                    event.target.value && !isValidThaiNationalId(event.target.value)
                      ? 'กรุณากรอกเลขบัตรประชาชนให้ถูกต้อง'
                      : '',
                  );
                  setNationalId(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1"
              />
              <FieldError id={validation.errorId('nationalId')} message={validation.errors.nationalId} />
            </label>
            <label className="block text-sm">
              จังหวัดร้าน
              <select
                required
                {...validation.fieldProps('shopProvince', 'จังหวัดร้าน')}
                value={shopProvince}
                onChange={(event) => {
                  setShopProvince(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1"
              >
                <option value="">เลือกจังหวัด</option>
                {THAI_PROVINCES.map((province) => (
                  <option key={province} value={province}>
                    {province}
                  </option>
                ))}
              </select>
              <FieldError id={validation.errorId('shopProvince')} message={validation.errors.shopProvince} />
            </label>
            <label className="block text-sm">
              รายละเอียดร้าน
              <textarea
                maxLength={2000}
                value={shopDescription}
                onChange={(event) => setShopDescription(event.target.value)}
                className="field-control mt-1"
              />
            </label>
            <label className="block text-sm">
              ที่อยู่ฟาร์ม
              <input
                maxLength={500}
                value={farmAddress}
                onChange={(event) => setFarmAddress(event.target.value)}
                className="field-control mt-1"
              />
            </label>
            <button
              disabled={openMutation.isPending}
              className="button-primary sm:col-span-2 disabled:opacity-50"
            >
              {openMutation.isPending ? 'กำลังเปิดร้าน…' : 'เปิดร้าน'}
            </button>
          </form>
        </>
      ) : (
        <>
          {profileQuery.isPending ? (
            <p role="status" className="mt-4">
              กำลังโหลดข้อมูลร้าน…
            </p>
          ) : profileQuery.isError ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
              <p role="alert" className="text-red-800">
                โหลดข้อมูลร้านไม่สำเร็จ
              </p>
              <button
                type="button"
                disabled={profileQuery.isFetching}
                onClick={() => void profileQuery.refetch()}
                className="mt-2 min-h-10 rounded-md px-2 text-sm font-medium text-green-900 underline disabled:opacity-50"
              >
                {profileQuery.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
              </button>
            </div>
          ) : (
            <>
              <div className="surface flex flex-wrap items-center justify-between gap-4 border-forest-100 bg-gradient-to-br from-white to-forest-50/60 p-5 sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-forest-700">หน้าร้านของคุณ</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-forest-950">
                    {profileQuery.data.shopName}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {profileQuery.data.province || 'ยังไม่ได้ระบุจังหวัด'} ·{' '}
                    {productsQuery.data?.filter((product) => product.status !== 'INACTIVE').length ?? '—'}{' '}
                    สินค้าที่แสดง
                  </p>
                </div>
                <StatusBadge kind="farmer" status={profileQuery.data.verificationStatus} />
              </div>
              <details className="mt-4 rounded-2xl border border-line bg-white px-4 shadow-card">
                <summary className="min-h-10 cursor-pointer py-2 font-semibold text-green-900">
                  แก้ไขข้อมูลร้าน
                </summary>
                <ProfileEditor
                  profile={profileQuery.data}
                  onSave={(profile) => profileMutation.mutate(profile)}
                  isSaving={profileMutation.isPending}
                />
              </details>
            </>
          )}
          {profileQuery.data && profileQuery.data.verificationStatus !== 'APPROVED' && (
            <div className="mt-5 rounded-lg bg-amber-50 p-4 text-amber-900">
              <div className="flex flex-wrap items-center gap-2">
                <span>สถานะร้าน</span>
                {profileQuery.data && (
                  <StatusBadge kind="farmer" status={profileQuery.data.verificationStatus} />
                )}
                <span>เพิ่มหรือแก้ไขสินค้าได้เมื่อร้านได้รับอนุมัติ</span>
              </div>
              <button
                type="button"
                disabled={profileQuery.isFetching}
                onClick={() => void profileQuery.refetch()}
                className="mt-2 underline disabled:opacity-50"
              >
                {profileQuery.isFetching ? 'กำลังตรวจสอบ…' : 'ตรวจสอบสถานะล่าสุด'}
              </button>
            </div>
          )}
          {profileQuery.data?.verificationStatus === 'APPROVED' && (
            <section className="mt-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-forest-950">สินค้าในร้าน</h2>
                  <p className="mt-1 text-sm text-muted">รายการสินค้าและสต็อกในร้าน</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowArchivedProducts((value) => !value)}
                    className="button-secondary"
                  >
                    {showArchivedProducts ? 'กลับไปสินค้าที่แสดง' : 'ดูสินค้าเก็บเข้าคลัง'}
                  </button>
                  {!showArchivedProducts && (
                    <button type="button" onClick={startNewProduct} className="button-primary">
                      เพิ่มสินค้า
                    </button>
                  )}
                </div>
              </div>
              <details
                ref={productFormRef}
                className="rounded-2xl border border-line bg-white px-4 shadow-card"
              >
                <summary className="min-h-10 cursor-pointer py-2 font-semibold text-green-900">
                  {editingProductId ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}
                </summary>
                <form
                  noValidate
                  onSubmit={submitProduct}
                  className="grid gap-4 border-t border-line py-5 sm:grid-cols-2"
                >
                  <h3 className="sm:col-span-2 font-semibold">{editingProductId ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'}</h3>
                  <label className="text-sm">
                    ชื่อสินค้า
                    <input
                      required
                      {...validation.fieldProps('productName', 'ชื่อสินค้า')}
                      maxLength={160}
                      value={productForm.name}
                      onChange={(e) => {
                        setProductForm((v) => ({ ...v, name: e.target.value }));
                        validation.handleChange(e);
                      }}
                      className="field-control mt-1"
                    />
                    <FieldError
                      id={validation.errorId('productName')}
                      message={validation.errors.productName}
                    />
                  </label>
                  <label className="text-sm">
                    หมวดหมู่
                    <select
                      required
                      {...validation.fieldProps('productCategory', 'หมวดหมู่สินค้า')}
                      value={productForm.categoryId}
                      onChange={(e) => {
                        setProductForm((v) => ({ ...v, categoryId: e.target.value }));
                        validation.handleChange(e);
                      }}
                      className="field-control mt-1"
                    >
                      <option value="">เลือกหมวดหมู่</option>
                      {categoriesQuery.data?.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      id={validation.errorId('productCategory')}
                      message={validation.errors.productCategory}
                    />
                    {categoriesQuery.isPending && (
                      <span role="status" className="mt-1 block text-xs text-stone-500">
                        กำลังโหลดหมวดหมู่…
                      </span>
                    )}
                    {categoriesQuery.isError && (
                      <span className="mt-1 block text-xs text-red-700">
                        โหลดหมวดหมู่ไม่สำเร็จ{' '}
                        <button
                          type="button"
                          disabled={categoriesQuery.isFetching}
                          onClick={() => void categoriesQuery.refetch()}
                          className="font-medium underline disabled:opacity-50"
                        >
                          ลองอีกครั้ง
                        </button>
                      </span>
                    )}
                  </label>
                  <label className="text-sm">
                    ราคา
                    <input
                      required
                      {...validation.fieldProps('productPrice', 'ราคา')}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={productPriceValue}
                      onChange={(e) => {
                        const value = e.target.value;
                        setProductPriceValue(value);
                        if (value !== '') setProductForm((v) => ({ ...v, price: Number(value) }));
                        validation.handleChange(e);
                      }}
                      className="field-control mt-1"
                    />
                    <FieldError
                      id={validation.errorId('productPrice')}
                      message={validation.errors.productPrice}
                    />
                  </label>
                  <label className="text-sm">
                    จำนวนคงเหลือ
                    <input
                      required
                      {...validation.fieldProps('productStock', 'จำนวนสินค้า')}
                      type="number"
                      min="0"
                      step="1"
                      value={productStockValue}
                      onChange={(e) => {
                        const value = e.target.value;
                        setProductStockValue(value);
                        if (value !== '') setProductForm((v) => ({ ...v, stock: Number(value) }));
                        validation.handleChange(e);
                      }}
                      className="field-control mt-1"
                    />
                    <FieldError
                      id={validation.errorId('productStock')}
                      message={validation.errors.productStock}
                    />
                  </label>
                  <label className="text-sm">
                    หน่วย
                    <input
                      required
                      {...validation.fieldProps('productUnit', 'หน่วยจำหน่าย')}
                      maxLength={32}
                      value={productForm.unit}
                      onChange={(e) => {
                        setProductForm((v) => ({ ...v, unit: e.target.value }));
                        validation.handleChange(e);
                      }}
                      className="field-control mt-1"
                    />
                    <FieldError
                      id={validation.errorId('productUnit')}
                      message={validation.errors.productUnit}
                    />
                  </label>
                  <label className="text-sm">
                    SKU (ไม่บังคับ)
                    <input
                      maxLength={64}
                      value={productForm.sku ?? ''}
                      onChange={(e) => setProductForm((v) => ({ ...v, sku: e.target.value }))}
                      className="field-control mt-1"
                    />
                  </label>
                  <label className="text-sm sm:col-span-2">
                    รายละเอียด
                    <textarea
                      maxLength={5000}
                      value={productForm.description ?? ''}
                      onChange={(e) => setProductForm((v) => ({ ...v, description: e.target.value }))}
                      className="field-control mt-1"
                    />
                  </label>
                  <label className="text-sm sm:col-span-2">
                    รูปสินค้า (JPG, PNG, WEBP ไม่เกิน 5 MB ต่อรูป)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={selectProductImages}
                      className="mt-1 block w-full"
                    />
                  </label>
                  {imageError && (
                    <p role="alert" className="sm:col-span-2 text-red-700">
                      {imageError}
                    </p>
                  )}
                  {pendingImages.map((image) => (
                    <div
                      key={image.preview}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-2"
                    >
                      <img
                        src={image.preview}
                        alt={image.file.name}
                        className="h-16 w-20 rounded object-cover"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm">{image.file.name}</span>
                      <label className="text-xs">
                        <input
                          type="radio"
                          name="new-primary-image"
                          checked={image.isPrimary}
                          onChange={() =>
                            setPendingImages((current) =>
                              current.map((item) => ({ ...item, isPrimary: item.preview === image.preview })),
                            )
                          }
                        />{' '}
                        รูปหลัก
                      </label>
                      <button
                        type="button"
                        onClick={() => removePendingImage(image.preview)}
                        className="text-sm text-red-700"
                      >
                        นำออก
                      </button>
                    </div>
                  ))}
                  {editingProductId && (
                    <div className="sm:col-span-2">
                      <h4 className="mb-2 text-sm font-semibold">รูปที่บันทึกแล้ว</h4>
                      {productsQuery.isPending ? (
                        <p role="status" className="text-sm">
                          กำลังโหลดรูปสินค้า…
                        </p>
                      ) : (editingProduct?.images?.length ?? 0) === 0 ? (
                        <p className="text-sm text-stone-600">สินค้านี้ยังไม่มีรูป</p>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          {editingProduct?.images?.map((image) => (
                            <div
                              key={image.id}
                              className="w-36 rounded-xl border border-line bg-white p-2 shadow-card"
                            >
                              <img
                                src={productImageUrl(image)}
                                alt="รูปสินค้าที่บันทึกแล้ว"
                                className="aspect-square w-full rounded object-cover"
                              />
                              <button
                                type="button"
                                disabled={primaryImageMutation.isPending}
                                onClick={() =>
                                  primaryImageMutation.mutate({
                                    productId: editingProduct.id,
                                    imageId: image.id,
                                  })
                                }
                                className="mt-2 text-xs text-green-800 underline"
                              >
                                {image.isPrimary ? 'รูปหลัก' : 'ตั้งเป็นรูปหลัก'}
                              </button>
                              <button
                                type="button"
                                disabled={deleteImageMutation.isPending}
                                onClick={() =>
                                  setImageToDelete({
                                    productId: editingProduct.id,
                                    imageId: image.id,
                                    productName: editingProduct.name,
                                  })
                                }
                                className="ml-2 text-xs text-red-700 underline"
                              >
                                ลบรูป
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {productMutation.isPending && pendingImages.length > 0 && (
                    <p role="status" className="sm:col-span-2 text-green-800">
                      กำลังบันทึกสินค้าและอัปโหลดรูปภาพ…
                    </p>
                  )}
                  <div className="flex gap-3 sm:col-span-2">
                    <button
                      disabled={productMutation.isPending}
                      className="button-primary disabled:opacity-50"
                    >
                      {productMutation.isPending
                        ? 'กำลังบันทึกและอัปโหลด…'
                        : editingProductId
                          ? 'บันทึกสินค้า'
                          : 'เพิ่มสินค้า'}
                    </button>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={() => {
                          pendingImages.forEach(({ preview }) => URL.revokeObjectURL(preview));
                          setPendingImages([]);
                          setEditingProductId(null);
                          setProductForm(blankProduct);
                          setProductPriceValue(String(blankProduct.price));
                          setProductStockValue(String(blankProduct.stock));
                          setImageError('');
                          if (productFormRef.current) productFormRef.current.open = false;
                        }}
                        className="button-secondary"
                      >
                        ยกเลิก
                      </button>
                    )}
                  </div>
                </form>
              </details>
              {productsQuery.isPending ? (
                <p role="status" className="mt-5">
                  กำลังโหลดสินค้า…
                </p>
              ) : productsQuery.isError ? (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                  <p role="alert" className="text-red-800">
                    โหลดสินค้าไม่สำเร็จ
                  </p>
                  <button
                    type="button"
                    disabled={productsQuery.isFetching}
                    onClick={() => void productsQuery.refetch()}
                    className="mt-2 min-h-10 rounded-md px-2 text-sm font-medium text-green-900 underline disabled:opacity-50"
                  >
                    {productsQuery.isFetching ? 'กำลังโหลด…' : 'ลองอีกครั้ง'}
                  </button>
                </div>
              ) : displayedProducts.length === 0 ? (
                <p className="mt-5 text-stone-600">
                  {showArchivedProducts ? 'ยังไม่มีสินค้าที่เก็บเข้าคลัง' : 'ยังไม่มีสินค้าในหน้าร้าน'}
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {displayedProducts.map((product) => (
                    <article
                      key={product.id}
                      className="surface flex flex-wrap items-center gap-4 p-3 sm:p-4"
                    >
                      {(() => {
                        const image = product.images?.find((item) => item.isPrimary) ?? product.images?.[0];
                        return image ? (
                          <img
                            src={productImageUrl(image)}
                            alt={product.name}
                            className="h-20 w-20 rounded-xl bg-canvas object-cover"
                          />
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-forest-50 text-center text-xs font-medium text-forest-800">
                            ไม่มีรูป
                          </div>
                        );
                      })()}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-base text-forest-950">{product.name}</strong>
                          <StatusBadge kind="product" status={product.status} />
                        </div>
                        <p className="mt-1 text-sm font-bold tabular-nums text-forest-900">
                          ฿{Number(product.price).toLocaleString('th-TH', { minimumFractionDigits: 2 })}{' '}
                          <span className="font-normal text-muted">/ {product.unit}</span>
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          คงเหลือ {product.stock} {product.unit}
                          {product.sku ? ` · SKU ${product.sku}` : ''}
                        </p>
                      </div>
                      <div
                        className="relative ml-auto"
                        ref={openProductMenuId === product.id ? productMenuRef : null}
                      >
                        <button
                          type="button"
                          aria-label={`เมนูจัดการสินค้า ${product.name}`}
                          aria-haspopup="menu"
                          aria-expanded={openProductMenuId === product.id}
                          disabled={
                            deleteProductMutation.isPending ||
                            archiveProductMutation.isPending ||
                            restoreProductMutation.isPending
                          }
                          onClick={() =>
                            setOpenProductMenuId((current) => (current === product.id ? null : product.id))
                          }
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line text-stone-700 transition hover:bg-forest-50 hover:text-forest-900 focus-visible:outline-2 focus-visible:outline-forest-700 disabled:opacity-50"
                        >
                          <MoreVertical size={20} aria-hidden="true" />
                        </button>
                        {openProductMenuId === product.id && (
                          <div
                            role="menu"
                            aria-label={`จัดการ ${product.name}`}
                            className="absolute right-0 top-full z-20 mt-1 grid w-52 gap-1 rounded-xl border border-line bg-white p-2 shadow-xl"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenProductMenuId(null);
                                editProduct(product);
                              }}
                              className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm text-stone-800 hover:bg-forest-50 focus-visible:outline-2 focus-visible:outline-forest-700"
                            >
                              <Pencil size={16} aria-hidden="true" />
                              {getProductMenuActionLabel('edit')}
                            </button>
                            {getProductMenuActions(product.status).includes('restore') ? (
                              <button
                                type="button"
                                role="menuitem"
                                disabled={restoreProductMutation.isPending}
                                onClick={() => {
                                  setOpenProductMenuId(null);
                                  restoreProductMutation.mutate(product.id);
                                }}
                                className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm text-forest-800 hover:bg-forest-50 focus-visible:outline-2 focus-visible:outline-forest-700 disabled:opacity-50"
                              >
                                <RotateCcw size={16} aria-hidden="true" />
                                {getProductMenuActionLabel('restore')}
                              </button>
                            ) : (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenProductMenuId(null);
                                  setProductToArchive(product);
                                }}
                                className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm text-stone-700 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-forest-700"
                              >
                                <Archive size={16} aria-hidden="true" />
                                {getProductMenuActionLabel('archive')}
                              </button>
                            )}
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenProductMenuId(null);
                                setProductToDelete(product);
                              }}
                              className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-left text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-700"
                            >
                              <Trash2 size={16} aria-hidden="true" />
                              {getProductMenuActionLabel('delete')}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
      {imageToDelete && (
        <ConfirmationModal
          title="ยืนยันลบรูปสินค้า"
          description={`ต้องการลบรูปภาพที่บันทึกไว้ของสินค้า “${imageToDelete.productName}” ใช่หรือไม่?`}
          confirmLabel="ยืนยันลบรูป"
          pendingLabel="กำลังลบ…"
          isPending={deleteImageMutation.isPending}
          onCancel={() => setImageToDelete(null)}
          onConfirm={() =>
            deleteImageMutation.mutate({
              productId: imageToDelete.productId,
              imageId: imageToDelete.imageId,
            })
          }
        />
      )}
      {productToArchive && (
        <ConfirmationModal
          title="เก็บสินค้าเข้าคลัง"
          description={`ต้องการเก็บ “${productToArchive.name}” เข้าคลังหรือไม่? สินค้าจะถูกซ่อนจากหน้าร้าน แต่ข้อมูลและรูปภาพจะยังคงอยู่ และสามารถนำกลับมาขายได้`}
          confirmLabel="เก็บเข้าคลัง"
          pendingLabel="กำลังเก็บเข้าคลัง…"
          isPending={archiveProductMutation.isPending}
          onCancel={() => setProductToArchive(null)}
          onConfirm={confirmProductArchive}
        />
      )}
      {productToDelete && (
        <ConfirmationModal
          title="ยืนยันลบสินค้าถาวร"
          description={`คุณแน่ใจหรือไม่ว่าต้องการลบ “${productToDelete.name}” ออกจากระบบถาวร? การดำเนินการนี้ไม่สามารถย้อนกลับได้`}
          confirmLabel="ยืนยันลบถาวร"
          pendingLabel="กำลังลบถาวร…"
          isPending={deleteProductMutation.isPending}
          onCancel={() => setProductToDelete(null)}
          onConfirm={confirmProductDelete}
        >
          <div className="mt-5 rounded-2xl border border-line bg-stone-50 p-4">
            <p className="mb-3 text-sm font-semibold text-stone-700">
              โปรดตรวจสอบรายละเอียดสินค้าให้ถูกต้องก่อนยืนยันการลบ
            </p>
            <div className="flex items-start gap-4">
              {(() => {
                const image =
                  productToDelete.images?.find((item) => item.isPrimary) ?? productToDelete.images?.[0];
                return image ? (
                  <img
                    src={productImageUrl(image)}
                    alt={productToDelete.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-forest-50 p-2 text-center text-xs text-forest-800 sm:h-24 sm:w-24">
                    ไม่มีรูปสินค้า
                  </div>
                );
              })()}
              <div className="min-w-0 flex-1">
                <h3 className="break-words font-bold text-forest-950">{productToDelete.name}</h3>
                <dl className="mt-2 grid gap-x-3 gap-y-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline text-muted">SKU: </dt>
                    <dd className="inline break-all text-stone-800">{productToDelete.sku || 'ไม่มีข้อมูล'}</dd>
                  </div>
                  <div>
                    <dt className="inline text-muted">หมวดหมู่: </dt>
                    <dd className="inline text-stone-800">{productToDelete.category?.name || 'ไม่มีข้อมูล'}</dd>
                  </div>
                  <div>
                    <dt className="inline text-muted">ราคา: </dt>
                    <dd className="inline text-stone-800">
                      ฿{Number(productToDelete.price).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-muted">คงเหลือ: </dt>
                    <dd className="inline text-stone-800">
                      {productToDelete.stock} {productToDelete.unit}
                    </dd>
                  </div>
                  {productToDelete.farmer?.shopName && (
                    <div className="sm:col-span-2">
                      <dt className="inline text-muted">ร้านค้า: </dt>
                      <dd className="inline text-stone-800">{productToDelete.farmer.shopName}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
            <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-stone-600">
              การลบถาวรทำได้เฉพาะสินค้าที่ไม่มี Order, Review หรือ Cart อ้างอิง ระบบจะลบเฉพาะรูปภาพของสินค้านี้ หากมีข้อมูลอ้างอิง
              ระบบจะปฏิเสธและแนะนำให้เก็บเข้าคลังแทน
            </p>
          </div>
        </ConfirmationModal>
      )}
    </section>
  );
}

function ProfileEditor({
  profile,
  onSave,
  isSaving,
}: {
  profile: FarmerProfile;
  onSave: (profile: FarmerProfile) => void;
  isSaving: boolean;
}) {
  const [value, setValue] = useState(profile);
  const validation = useInlineValidation();
  useEffect(() => {
    setValue(profile);
    validation.clearValidation();
  }, [profile, validation.clearValidation]);
  return (
    <form
      noValidate
      className="mt-5 grid gap-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (isSaving) return;
        if (!validation.validateForm(event.currentTarget)) return;
        onSave(value);
      }}
    >
      <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold">ข้อมูลร้าน</h2>
        <StatusBadge kind="farmer" status={profile.verificationStatus} />
      </div>
      <label className="text-sm">
        ชื่อร้าน
        <input
          required
          {...validation.fieldProps('profileShopName', 'ชื่อร้าน')}
          maxLength={120}
          value={value.shopName}
          onChange={(e) => {
            setValue((v) => ({ ...v, shopName: e.target.value }));
            validation.handleChange(e);
          }}
          className="field-control mt-1"
        />
        <FieldError id={validation.errorId('profileShopName')} message={validation.errors.profileShopName} />
      </label>
      <label className="text-sm">
        จังหวัดร้าน
        <select
          required
          {...validation.fieldProps('profileProvince', 'จังหวัดร้าน')}
          value={value.province ?? ''}
          onChange={(e) => {
            setValue((v) => ({ ...v, province: e.target.value || null }));
            validation.handleChange(e);
          }}
          className="field-control mt-1"
        >
          <option value="">เลือกจังหวัด</option>
          {THAI_PROVINCES.map((province) => (
            <option key={province} value={province}>
              {province}
            </option>
          ))}
        </select>
        <FieldError id={validation.errorId('profileProvince')} message={validation.errors.profileProvince} />
      </label>
      <label className="text-sm">
        ที่อยู่ฟาร์ม
        <input
          maxLength={500}
          value={value.farmAddress ?? ''}
          onChange={(e) => setValue((v) => ({ ...v, farmAddress: e.target.value }))}
          className="field-control mt-1"
        />
      </label>
      <label className="text-sm sm:col-span-2">
        รายละเอียดร้าน
        <textarea
          maxLength={2000}
          value={value.description ?? ''}
          onChange={(e) => setValue((v) => ({ ...v, description: e.target.value }))}
          className="field-control mt-1"
        />
      </label>
      <button disabled={isSaving} className="button-primary w-fit disabled:opacity-50">
        {isSaving ? 'กำลังบันทึก…' : 'บันทึกข้อมูลร้าน'}
      </button>
    </form>
  );
}
