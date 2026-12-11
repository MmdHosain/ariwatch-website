"use client";
import { useEffect, useRef, useState } from "react";
import { authService } from "../../services/auth.service";

interface AuthModalProps { isOpen: boolean; onClose: () => void; dict: any; isFa: boolean; onSuccess: () => void; }
type AuthStep = 'mobile' | 'login' | 'register' | 'otp';
const digits = (v: string) => v.replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
const inputCls = "border-b border-gray-300 py-3 text-base focus:border-ariwatch-red outline-none";

export function AuthModal({ isOpen, onClose, dict, isFa, onSuccess }: AuthModalProps) {
  const [step, setStep] = useState<AuthStep>('mobile');
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const t = (en: string, fa: string) => isFa ? fa : en;

  useEffect(() => {
    if (!isOpen) return;
    setStep('mobile'); setIsAdmin(false); setPassword(''); setConfirmPassword(''); setOtp(''); setError('');
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector('input')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const focusable = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)');
        if (!focusable?.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [isOpen, onClose]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const normalizedMobile = digits(mobile);
    if (step === 'register' && password !== confirmPassword) {
      setError(t('Passwords do not match.', 'رمز عبور و تکرار آن یکسان نیستند.'));
      return;
    }
    setLoading(true);
    try {
      if (step === 'mobile') {
        const status = await authService.checkMobile(normalizedMobile);
        setIsAdmin(status.isAdmin);
        if (status.smsEnabled && !status.isAdmin) {
          await authService.requestOtp(normalizedMobile);
          setStep('otp');
        } else {
          setStep(status.exists ? 'login' : 'register');
        }
        return;
      }
      if (step === 'login') {
        if (isAdmin) await authService.adminLogin(normalizedMobile, password);
        else await authService.login(normalizedMobile, password);
      } else if (step === 'register') {
        await authService.register(normalizedMobile, password);
      } else {
        await authService.verifyOtp(normalizedMobile, digits(otp));
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Authentication failed.', 'ورود یا ثبت‌نام انجام نشد.'));
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const titles: Record<AuthStep, string> = {
    mobile: t('Sign In / Register', 'ورود یا ثبت‌نام'),
    login: isAdmin ? t('Admin Sign In', 'ورود ادمین') : t('Sign In', 'ورود به حساب کاربری'),
    register: t('Create Account', 'ثبت‌نام'),
    otp: t('Verify Code', 'تأیید کد پیامکی'),
  };
  const subtitles: Record<AuthStep, string> = {
    mobile: t('Enter your mobile number to continue.', 'شماره موبایل خود را وارد کنید.'),
    login: t('Enter your password to sign in.', 'رمز عبور خود را وارد کنید.'),
    register: t('Choose a password for your new account.', 'برای حساب جدید خود رمز عبور انتخاب کنید.'),
    otp: t('Enter the 6-digit code sent to your mobile.', 'کد ۶ رقمی ارسال‌شده به موبایل را وارد کنید.'),
  };
  const submitLabels: Record<AuthStep, string> = {
    mobile: t('Continue', 'ادامه'),
    login: t('Sign In', 'ورود'),
    register: t('Register', 'ثبت‌نام'),
    otp: t('Verify & Sign In', 'تأیید و ورود'),
  };
  const canSubmit = step === 'mobile'
    ? mobile.length >= 10
    : step === 'login'
      ? password.length >= 6
      : step === 'register'
        ? password.length >= 6 && confirmPassword.length >= 6
        : digits(otp).length === 6;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" dir={isFa ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white p-6 sm:p-8 md:p-12 shadow-2xl border border-gray-100">
        <button type="button" onClick={onClose} aria-label={t('Close', 'بستن')} className="absolute top-3 end-3 min-w-[40px] min-h-[40px] flex items-center justify-center text-2xl text-gray-500 hover:text-ariwatch-black">×</button>
        <h2 id="auth-title" className="text-2xl font-serif text-center mb-3">{titles[step]}</h2>
        <p className="text-sm text-gray-500 text-center mb-8">{subtitles[step]}</p>
        {error && <p role="alert" className="mb-5 p-3 bg-red-50 text-red-700 text-sm">{error}</p>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {step === 'mobile' && (
            <div className="flex flex-col gap-2">
              <label htmlFor="auth-mobile" className="text-xs font-bold">{dict.auth.mobileLabel}</label>
              <input id="auth-mobile" autoFocus required disabled={loading} type="tel" autoComplete="tel" inputMode="numeric" maxLength={16} value={mobile} onChange={e => setMobile(digits(e.target.value))} placeholder={dict.auth.mobilePlaceholder} dir="ltr" className={inputCls} />
            </div>
          )}
          {(step === 'login' || step === 'register') && (
            <div className="flex flex-col gap-2">
              <label htmlFor="auth-password" className="text-xs font-bold">{t('Password', 'رمز عبور')}</label>
              <input id="auth-password" autoFocus required disabled={loading} type="password" autoComplete={step === 'login' ? 'current-password' : 'new-password'} minLength={6} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} placeholder={t('At least 6 characters', 'حداقل ۶ کاراکتر')} dir="ltr" className={inputCls} />
            </div>
          )}
          {step === 'register' && (
            <div className="flex flex-col gap-2">
              <label htmlFor="auth-confirm-password" className="text-xs font-bold">{t('Confirm Password', 'تکرار رمز عبور')}</label>
              <input id="auth-confirm-password" required disabled={loading} type="password" autoComplete="new-password" minLength={6} maxLength={128} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder={t('Re-enter your password', 'رمز عبور را دوباره وارد کنید')} dir="ltr" className={inputCls} />
            </div>
          )}
          {step === 'otp' && (
            <div className="flex flex-col gap-2">
              <label htmlFor="auth-otp" className="text-xs font-bold">{t('Verification Code', 'کد تأیید')}</label>
              <input id="auth-otp" autoFocus required disabled={loading} type="text" inputMode="numeric" maxLength={6} value={otp} onChange={e => setOtp(digits(e.target.value))} placeholder="123456" dir="ltr" className={inputCls} />
            </div>
          )}
          <button disabled={loading || !canSubmit} className="bg-ariwatch-black text-white py-4 text-xs font-bold disabled:opacity-50">
            {loading ? t('Please wait…', 'لطفاً صبر کنید…') : submitLabels[step]}
          </button>
          {step !== 'mobile' && (
            <button type="button" disabled={loading} onClick={() => { setStep('mobile'); setIsAdmin(false); setPassword(''); setConfirmPassword(''); setOtp(''); setError(''); }} className="text-sm text-gray-600 hover:text-ariwatch-black">
              {t('Change mobile number', 'تغییر شماره موبایل')}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
