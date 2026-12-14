import { X, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Language } from '../types';

interface WelcomeModalProps {
  open: boolean;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onExplore: () => void;
  onBookNow: () => void;
}

export function WelcomeModal({
  open,
  lang,
  onChangeLang,
  onExplore,
  onBookNow,
}: WelcomeModalProps) {
  if (!open) return null;
  const isAr = lang === 'ar';
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F171A]/70 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div className="relative w-full max-w-xl bg-[#FAF7F4] border-t sm:border border-[#C69C53]/45 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col">
        {/* Velvet Espresso-Plum Editorial Header */}
        <div className="bg-[#1F171A] px-5 py-5 sm:px-8 sm:py-7 flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-xs font-medium text-[#C69C53]">
                {isAr
                  ? 'صالون ليان للتجميل · المدينة المنورة'
                  : 'Layan Beauty Lounge · Madinah'}
              </p>
              <div className="inline-flex items-center rounded-md bg-white/10 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`min-h-[30px] px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    lang === 'en' ? 'bg-[#C69C53] text-[#1F171A] font-semibold' : 'text-[#EFE2DC]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('ar')}
                  className={`min-h-[30px] px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    lang === 'ar' ? 'bg-[#C69C53] text-[#1F171A] font-semibold' : 'text-[#EFE2DC]'
                  }`}
                >
                  عربي
                </button>
              </div>
            </div>

            <h2
              id="welcome-modal-title"
              className="font-editorial text-2xl sm:text-3xl font-semibold text-[#FAF7F4] leading-snug"
            >
              {isAr
                ? 'أهلاً بكِ في ملاذكِ النسائي الفاخر'
                : 'Welcome to Your Private Women-Only Sanctuary'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onExplore}
            aria-label={isAr ? 'إغلاق النافذة الترحيبية' : 'Close welcome modal'}
            className="min-w-[44px] min-h-[44px] -me-1 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-8 pb-safe sm:pb-8 space-y-5 overflow-y-auto">
          <p className="text-sm sm:text-[15px] leading-relaxed text-[#1F171A]">
            {isAr
              ? 'استمتعي بتجربة تجميل وعناية متكاملة في حي سلطانة بالمدينة المنورة — استعرضي طقوس الحمام المغربي والعرائس والعناية بالشعر والأظافر، احجزي موعدكِ مع خبيرتكِ المفضلة أو اطلبي الخدمة المنزلية الخاصة مع متابعة مباشرة لحالة الحجز.'
              : 'Discover bespoke bridal artistry, authentic Moroccan Hammam rituals, hair therapy, and luxury nail care in Al-Sultana, Madinah. Reserve your private suite or VIP at-home appointment in seconds with live arrival updates.'}
          </p>

          <div className="flex items-center gap-2.5 text-xs text-[#5F4E54] pt-2 border-t border-[#E4D5CD]">
            <ShieldCheck className="w-4 h-4 text-[#8E6B28] shrink-0" />
            <span>
              {isAr
                ? 'خصوصية نسائية ١٠٠٪ · طاقم خبيرات بالكامل · تأكيد فوري عبر البريد والواتساب'
                : '100% private women-only suites · All-female master artists · Instant email & WhatsApp confirmation'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onBookNow}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D4AD67] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {isAr ? 'احجزي موعدكِ الآن' : 'Book Appointment Now'}
              </span>
              <ForwardArrow className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1F171A] text-[#FAF7F4] text-sm font-medium hover:bg-[#31252A] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {isAr ? 'استكشفي قائمة الخدمات' : 'Explore Salon Menu'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
