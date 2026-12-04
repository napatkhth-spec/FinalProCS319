import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { CheckCircle2, Sprout, UserRoundPlus } from 'lucide-react';
import { registerWithEmail } from '../features/auth/auth.service';
import {
  getRegistrationErrorMessage,
  registrationSuccessMessage,
  registrationSuccessTitle,
} from '../features/auth/registration-response';
import { Modal } from '../components/Modal';
import { useNotificationStore } from '../stores/notification.store';
import { useInlineValidation } from '../hooks/useInlineValidation';
import { FieldError } from '../components/FieldError';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState(registrationSuccessMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const submittingRef = useRef(false);
  const submittedRef = useRef(false);
  const notify = useNotificationStore((state) => state.notify);
  const validation = useInlineValidation();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || submittedRef.current || isSubmitted) return;
    if (!validation.validateForm(event.currentTarget)) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const message = await registerWithEmail(email, password, fullName);
      submittedRef.current = true;
      setPassword('');
      setSuccessMessage(message);
      setIsSubmitted(true);
      setShowSuccessModal(true);
    } catch (cause) {
      const message = getRegistrationErrorMessage(cause);
      notify('error', 'สมัครสมาชิกไม่สำเร็จ', message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-10rem)] max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.9fr_1fr] lg:gap-14 lg:px-8 lg:py-14">
      <div className="relative hidden min-h-[32rem] overflow-hidden rounded-[2rem] bg-[#dce9cc] p-10 text-forest-950 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full border-[4rem] border-forest-800/[0.08]"
        />
        <Link
          to="/"
          className="relative inline-flex w-fit items-center gap-2 text-sm font-bold text-forest-800"
        >
          <Sprout size={19} /> Local Farmer Market
        </Link>
        <div className="relative max-w-lg">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/70">
            <UserRoundPlus size={23} />
          </span>
          <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight">
            เริ่มต้นกับ
            <br />
            ตลาดที่ใส่ใจชุมชน
          </h2>
          <p className="mt-5 max-w-md leading-7 text-forest-900/75">
            สร้างบัญชีเพื่อเลือกซื้อผลผลิตจากเกษตรกร และเปิดร้านของคุณได้ในภายหลัง
          </p>
        </div>
        <p className="relative text-sm text-forest-900/60">ง่าย ใกล้ชุมชน และรู้ที่มาของผลผลิต</p>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="surface p-6 sm:p-9">
          <p className="page-heading__eyebrow">เริ่มต้นได้เลย</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest-950">สมัครสมาชิก</h1>
          <p className="mt-2 text-sm leading-6 text-muted">บัญชีใหม่เริ่มต้นเป็นผู้ซื้อ และเปิดร้านเพิ่มได้ภายหลัง</p>
          {isSubmitted ? (
            <div
              role="status"
              className="mt-6 rounded-2xl border border-forest-100 bg-forest-50 p-5 text-forest-900"
            >
              <p className="font-semibold">{successMessage}</p>
              <Link
                to="/login"
                className="mt-3 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
              >
                ไปหน้าเข้าสู่ระบบ
              </Link>
            </div>
          ) : (
            <form noValidate className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <label className="block text-sm font-semibold text-stone-700">
                ชื่อ-นามสกุล
                <input
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    validation.handleChange(event);
                  }}
                  className="field-control mt-1.5"
                  {...validation.fieldProps('fullName', 'ชื่อ-นามสกุล')}
                />
                <FieldError id={validation.errorId('fullName')} message={validation.errors.fullName} />
              </label>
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
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    validation.handleChange(event);
                  }}
                  className="field-control mt-1.5"
                  {...validation.fieldProps('password', 'รหัสผ่าน')}
                />
                <FieldError id={validation.errorId('password')} message={validation.errors.password} />
                <span className="mt-1 block text-xs font-normal text-muted">อย่างน้อย 12 ตัวอักษร</span>
              </label>
              <button disabled={isSubmitting} className="button-primary w-full !min-h-12">
                {isSubmitting ? 'กำลังสมัคร…' : 'สร้างบัญชี'}
              </button>
            </form>
          )}
          <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
            มีบัญชีแล้ว?{' '}
            <Link className="font-bold text-forest-800 hover:underline" to="/login">
              เข้าสู่ระบบ
            </Link>
          </p>
        </div>
      </div>
      {isSubmitted && showSuccessModal && (
        <Modal title={registrationSuccessTitle} onClose={() => setShowSuccessModal(false)}>
          <div className="mt-5 text-center">
            <CheckCircle2 size={58} className="mx-auto text-forest-600" aria-hidden="true" />
            <p className="mt-4 leading-6 text-stone-700">{successMessage}</p>
            <Link to="/login" data-modal-initial-focus className="button-primary mt-6 w-full !min-h-12">
              เข้าสู่ระบบ
            </Link>
          </div>
        </Modal>
      )}
    </section>
  );
}
