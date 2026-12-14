import { Mail, X, CheckCircle2 } from 'lucide-react';
import type { EmailNotificationPreview, Language } from '../types';

interface ResendToastProps {
  email: EmailNotificationPreview | null;
  lang: Language;
  onDismiss: () => void;
}

export function ResendToast({ email, lang, onDismiss }: ResendToastProps) {
  if (!email) return null;

  const isAr = lang === 'ar';
  const modeLabel =
    email.mode === 'live'
      ? isAr
        ? 'تم إرسال إشعار البريد الإلكتروني بنجاح'
        : 'Automated Email Delivered via Resend'
      : isAr
        ? 'معاينة إشعار البريد الإلكتروني التلقائي'
        : 'Resend Email Preview (Simulation Mode)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 inset-x-3 sm:top-auto sm:inset-x-auto sm:end-5 sm:bottom-5 z-50 sm:w-[400px] bg-[#1F171A] text-[#FAF7F4] border border-[#C69C53]/55 rounded-xl shadow-2xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#C69C53]">
          <Mail className="w-4 h-4 shrink-0" />
          <span>{modeLabel}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss email preview'}
          className="text-[#EFE2DC]/70 hover:text-white min-w-[36px] min-h-[36px] -m-2 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="mt-2 text-sm font-semibold text-[#FAF7F4] leading-snug">
        {email.subject[lang]}
      </p>
      <p className="mt-1 text-xs text-[#EFE2DC]/90 leading-relaxed">{email.summary[lang]}</p>

      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#EFE2DC]/75">
        <span className="truncate">
          {isAr ? 'إلى:' : 'To:'} {email.to}
        </span>
        <span className="inline-flex items-center gap-1 text-[#C69C53] shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {email.referenceCode || (isAr ? 'تأكيد فوري' : 'Instant Dispatch')}
        </span>
      </div>
    </div>
  );
}
