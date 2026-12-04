import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { loginWithEmail } from '../features/auth/auth.service';
import { useAuthStore } from '../stores/auth.store';
import { queryClient } from '../lib/query-client';
import { ArrowRight, Sprout } from 'lucide-react';
import { useInlineValidation } from '../hooks/useInlineValidation';
import { FieldError } from '../components/FieldError';

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const validation = useInlineValidation();
  const submittingRef = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!validation.validateForm(event.currentTarget)) return;
    submittingRef.current = true;
    setError('');
    setIsSubmitting(true);
    try {
      const session = await loginWithEmail(email, password);
      queryClient.clear();
      setSession(session.user, session.accessToken);
      navigate('/', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-10rem)] max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_0.9fr] lg:gap-14 lg:px-8 lg:py-14">
      <div className="relative hidden min-h-[32rem] overflow-hidden rounded-[2rem] bg-forest-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-20 h-80 w-80 rounded-full border-[4rem] border-white/[0.06]"
        />
        <Link
          to="/"
          className="relative inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/80 hover:text-white"
        >
          <Sprout size={19} /> Local Farmer Market
        </Link>
        <div className="relative max-w-lg">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#d9e9be]">กลับมาที่ตลาดของเรา</p>
          <h2 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight">
            ชุมชนเกษตรกร
            <br />
            อยู่ใกล้แค่คลิก
          </h2>
          <p className="mt-5 max-w-md leading-7 text-white/70">
            เข้าสู่ระบบเพื่อเลือกซื้อสินค้า ติดตามคำสั่งซื้อ หรือจัดการร้านค้าของคุณ
          </p>
        </div>
        <p className="relative text-sm text-white/55">Local Farmer Market · ตลาดชุมชนเพื่อเกษตรกรไทย</p>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="surface p-6 sm:p-9">
          <p className="page-heading__eyebrow">ยินดีต้อนรับกลับ</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest-950">เข้าสู่ระบบ</h1>
          <p className="mt-2 text-sm leading-6 text-muted">ใช้บัญชีของคุณเพื่อไปต่อใน Local Farmer Market</p>
          <form noValidate className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block text-sm font-semibold text-stone-700">
              อีเมล
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1.5"
                {...validation.fieldProps('email', 'อีเมล')}
              />
              <FieldError id={validation.errorId('email')} message={validation.errors.email} />
            </label>
            <label className="block text-sm font-semibold text-stone-700">
              รหัสผ่าน
              <input
                required
                type="password"
                minLength={12}
                maxLength={128}
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  validation.handleChange(event);
                }}
                className="field-control mt-1.5"
                {...validation.fieldProps('password', 'รหัสผ่าน')}
              />
              <FieldError id={validation.errorId('password')} message={validation.errors.password} />
            </label>
            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}
            <button disabled={isSubmitting} className="button-primary w-full !min-h-12">
              {isSubmitting ? (
                'กำลังเข้าสู่ระบบ…'
              ) : (
                <>
                  เข้าสู่ระบบ <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
          <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
            ยังไม่มีบัญชี?{' '}
            <Link className="font-bold text-forest-800 hover:underline" to="/register">
              สมัครสมาชิก
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
