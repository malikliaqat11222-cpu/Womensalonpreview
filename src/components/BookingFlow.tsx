import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Home,
  MapPin,
  MessageCircle,
  Sparkles,
  Store,
  UserCheck,
} from 'lucide-react';
import type {
  Booking,
  BookingLocation,
  BookingStatus,
  EmailNotificationPreview,
  Language,
  PublicCatalogState,
} from '../types';
import {
  CATEGORY_LABELS,
  formatDuration,
  formatNumber,
  formatSar,
  formatTimeSlot,
  getStatusLabel,
  MADINAH_DISTRICTS,
  TIME_SLOTS,
} from '../i18n';
import { SafeImage } from './SafeImage';
import { SpecialistPortrait } from './SpecialistPortrait';
import { apiFetch } from '../lib/apiClient';

const HOME_SERVICE_FEE_SAR = 150;

interface BookingFlowProps {
  lang: Language;
  catalog: PublicCatalogState;
  selectedServiceIds: string[];
  selectedProducts: Record<string, number>;
  preselectedSpecialistId?: string;
  onToggleService: (id: string) => void;
  onAddProduct: (id: string) => void;
  onRemoveProduct: (id: string) => void;
  onBackToSalon: () => void;
  onBookingCreated: (booking: Booking, emailPreview?: EmailNotificationPreview) => void;
}

function getNextDays(
  count: number,
  lang: Language
): Array<{ iso: string; dayLabel: string; numLabel: string }> {
  const result = [];
  const base = new Date();
  const locale = lang === 'ar' ? 'ar-SA' : 'en-US';
  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayLabel =
      i === 0
        ? lang === 'ar'
          ? 'اليوم'
          : 'Today'
        : i === 1
          ? lang === 'ar'
            ? 'غداً'
            : 'Tomorrow'
          : d.toLocaleDateString(locale, { weekday: 'short' });
    const numLabel = d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    result.push({ iso, dayLabel, numLabel });
  }
  return result;
}

export function BookingFlow({
  lang,
  catalog,
  selectedServiceIds,
  selectedProducts,
  preselectedSpecialistId,
  onToggleService,
  onAddProduct,
  onRemoveProduct,
  onBackToSalon,
  onBookingCreated,
}: BookingFlowProps) {
  const isAr = lang === 'ar';
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const days = useMemo(() => getNextDays(7, lang), [lang]);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [location, setLocation] = useState<BookingLocation>('in_salon');
  const [districtId, setDistrictId] = useState<string>(MADINAH_DISTRICTS[0].id);
  const [addressNotes, setAddressNotes] = useState('');
  const [specialistId, setSpecialistId] = useState<string>(preselectedSpecialistId || 'any');
  const [date, setDate] = useState<string>(days[0].iso);
  const [timeSlotId, setTimeSlotId] = useState<string>(TIME_SLOTS[2].id);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedSpecialistId) {
      setSpecialistId(preselectedSpecialistId);
    }
  }, [preselectedSpecialistId]);

  const selectedServices = catalog.services.filter((s) => selectedServiceIds.includes(s.id));
  const selectedProductList = Object.entries(selectedProducts)
    .map(([id, qty]) => {
      const product = catalog.products.find((p) => p.id === id);
      return product && qty > 0 ? { product, qty } : null;
    })
    .filter((x): x is { product: (typeof catalog.products)[number]; qty: number } => Boolean(x));

  const subtotalSar =
    selectedServices.reduce((sum, s) => sum + s.priceSar, 0) +
    selectedProductList.reduce((sum, p) => sum + p.product.priceSar * p.qty, 0);
  const homeFee = location === 'home_service' ? HOME_SERVICE_FEE_SAR : 0;
  const totalSar = subtotalSar + homeFee;
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMins, 0);
  const hasItems = selectedServices.length > 0 || selectedProductList.length > 0;

  const availableSpecialists = catalog.specialists.filter((s) => s.available);

  const stepsMeta = [
    { num: 1 as const, label: isAr ? 'الخدمات' : 'Rituals' },
    { num: 2 as const, label: isAr ? 'الموقع والخبيرة' : 'Location & Artist' },
    { num: 3 as const, label: isAr ? 'التاريخ والوقت' : 'Date & Time' },
    { num: 4 as const, label: isAr ? 'بياناتكِ والتأكيد' : 'Details & Confirm' },
  ];

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!hasItems) {
      setError(isAr ? 'يرجى اختيار خدمة واحدة على الأقل.' : 'Please select at least one service.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientPhone,
          clientEmail,
          language: lang,
          location,
          madinahDistrictId: location === 'home_service' ? districtId : undefined,
          addressNotes: location === 'home_service' ? addressNotes : undefined,
          specialistId,
          date,
          timeSlotId,
          serviceIds: selectedServiceIds,
          productItems: selectedProductList.map((p) => ({ id: p.product.id, quantity: p.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'تعذر إتمام الحجز.' : 'Unable to complete booking.'));
      } else {
        onBookingCreated(data.booking, data.emailPreview);
      }
    } catch {
      setError(isAr ? 'خطأ في الاتصال بالخادم.' : 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-32 sm:py-10 lg:pb-12">
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToSalon}
            className="inline-flex items-center gap-1.5 min-h-[40px] -ms-1 px-1 text-xs font-medium text-[#5F4E54] hover:text-[#1F171A] mb-1 cursor-pointer"
          >
            <BackArrow className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة إلى قائمة الصالون' : 'Back to Sanctuary Menu'}</span>
          </button>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1F171A] leading-tight">
            {isAr ? 'احجزي تجربتكِ في صالون ليان' : 'Reserve Your Sanctuary Ritual'}
          </h1>
        </div>

        <ol className="flex items-center gap-3 sm:gap-4 text-xs overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {stepsMeta.map((s) => {
            const isCurrent = step === s.num;
            const isDone = step > s.num;
            return (
              <li key={s.num} className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (s.num < step || (s.num === 2 && hasItems)) setStep(s.num);
                  }}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] font-medium transition-colors cursor-pointer ${
                    isCurrent
                      ? 'text-[#1F171A]'
                      : isDone
                        ? 'text-[#8E6B28]'
                        : 'text-[#5F4E54]/60'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-semibold tabular-nums ${
                      isCurrent
                        ? 'bg-[#1F171A] text-[#C69C53]'
                        : isDone
                          ? 'bg-[#EFE2DC] text-[#8E6B28] border border-[#C69C53]'
                          : 'border border-[#D8C5BC] text-[#5F4E54]'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : formatNumber(s.num, lang)}
                  </span>
                  <span>{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-8">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#1F171A]">
                  {isAr ? '١. اختاري خدماتكِ ومنتجات العناية' : '1. Select Your Rituals & Home-Care'}
                </h2>
                <p className="text-sm text-[#5F4E54] mt-1">
                  {isAr
                    ? 'اجمعي أكثر من خدمة في زيارة واحدة مع حساب المدة والإجمالي تلقائياً.'
                    : 'Bundle multiple beauty services into one appointment—duration and price update automatically.'}
                </p>
              </div>

              <div className="divide-y divide-[#EFE2DC] border-y border-[#EFE2DC]">
                {catalog.services.map((srv) => {
                  const active = selectedServiceIds.includes(srv.id);
                  return (
                    <div
                      key={srv.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-14 h-16 rounded-t-full rounded-b-lg overflow-hidden bg-[#EFE2DC] border border-[#C69C53]/30 shrink-0">
                          <SafeImage
                            src={srv.imageUrl}
                            alt={srv.name[lang]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="text-[11px] text-[#8E6B28] font-medium">
                            {CATEGORY_LABELS[srv.category][lang]} · {formatDuration(srv.durationMins, lang)}
                          </p>
                          <p className="text-sm font-semibold text-[#1F171A] leading-snug">
                            {srv.name[lang]}
                          </p>
                          <p className="text-xs text-[#5F4E54] line-clamp-2 sm:line-clamp-1">
                            {srv.description[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 ps-[70px] sm:ps-0 shrink-0">
                        <span className="text-sm font-bold text-[#1F171A] tabular-nums">
                          {formatSar(srv.priceSar, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleService(srv.id)}
                          className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#1F171A] text-[#FAF7F4]'
                              : 'bg-[#EFE2DC] text-[#1F171A] hover:bg-[#C69C53]'
                          }`}
                        >
                          {active ? (isAr ? 'مضاف ✓' : 'Added ✓') : isAr ? '+ إضافة' : '+ Add'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 pt-2">
                <p className="text-xs font-semibold text-[#8E6B28]">
                  {isAr ? 'إضافات العناية المنزلية (اختياري)' : 'Optional Home-Care Boutique Additions'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {catalog.products.map((prd) => {
                    const qty = selectedProducts[prd.id] || 0;
                    return (
                      <div
                        key={prd.id}
                        className="p-3.5 rounded-xl border border-[#E4D5CD] bg-[#FAF7F4] flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1F171A] leading-snug">
                            {prd.name[lang]}
                          </p>
                          <p className="text-[11px] text-[#5F4E54] mt-0.5 tabular-nums">
                            {prd.size[lang]} · {formatSar(prd.priceSar, lang)}
                          </p>
                        </div>
                        <div className="shrink-0">
                          {qty > 0 ? (
                            <div className="inline-flex items-center gap-1.5 bg-[#EFE2DC] rounded-lg p-1">
                              <button
                                type="button"
                                onClick={() => onRemoveProduct(prd.id)}
                                className="w-8 h-8 rounded-md text-sm font-bold flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
                                aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                              >
                                −
                              </button>
                              <span className="text-xs font-semibold tabular-nums px-1.5">
                                {formatNumber(qty, lang)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onAddProduct(prd.id)}
                                className="w-8 h-8 rounded-md text-sm font-bold flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
                                aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddProduct(prd.id)}
                              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#EFE2DC] text-xs font-semibold text-[#1F171A] hover:bg-[#C69C53] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {isAr ? '+ أضيفي' : '+ Add'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-[#EFE2DC]">
                <button
                  type="button"
                  disabled={!hasItems}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <span>{isAr ? 'التالي: الموقع والخبيرة' : 'Next: Location & Artist'}</span>
                  <ForwardArrow className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-editorial text-3xl font-semibold text-[#1F171A]">
                  {isAr ? '٢. اختاري موقع الخدمة' : '2. Choose Sanctuary or Residence'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setLocation('in_salon')}
                    className={`p-5 rounded-xl border text-start transition-colors cursor-pointer ${
                      location === 'in_salon'
                        ? 'bg-[#EFE2DC] border-[#C69C53]'
                        : 'bg-[#FAF7F4] border-[#E4D5CD] hover:border-[#C69C53]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Store className="w-5 h-5 text-[#8E6B28]" />
                      <span className="text-xs font-semibold text-[#8E6B28]">
                        {isAr ? 'بدون رسوم إضافية' : 'Complimentary Suite'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1F171A]">
                      {isAr ? 'زيارة الصالون — حي سلطانة' : 'In-Salon Visit — Al-Sultana'}
                    </p>
                    <p className="text-xs text-[#5F4E54] mt-1 leading-relaxed">
                      {isAr
                        ? 'أجنحة نسائية مغلقة ١٠٠٪ مع ضيافة القهوة السعودية وماء الورد.'
                        : '100% private women-only suites in Madinah with Saudi coffee hospitality.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLocation('home_service')}
                    className={`p-5 rounded-xl border text-start transition-colors cursor-pointer ${
                      location === 'home_service'
                        ? 'bg-[#EFE2DC] border-[#C69C53]'
                        : 'bg-[#FAF7F4] border-[#E4D5CD] hover:border-[#C69C53]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <Home className="w-5 h-5 text-[#8E6B28]" />
                      <span className="text-xs font-semibold text-[#1F171A] tabular-nums">
                        +{formatSar(HOME_SERVICE_FEE_SAR, lang)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1F171A]">
                      {isAr ? 'الخدمة المنزلية الخاصة بالمدينة' : 'Private Home Service in Madinah'}
                    </p>
                    <p className="text-xs text-[#5F4E54] mt-1 leading-relaxed">
                      {isAr
                        ? 'تصل خبيراتنا إلى منزلكِ بحقيبة التجميل المضيئة مع تتبّع مباشر للوصول.'
                        : 'Senior female artists travel to your residence with our illuminated beauty trunk and live tracker.'}
                    </p>
                  </button>
                </div>

                {location === 'home_service' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                        {isAr ? 'الحي في المدينة المنورة' : 'Madinah District'}
                      </label>
                      <select
                        value={districtId}
                        onChange={(e) => setDistrictId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                      >
                        {MADINAH_DISTRICTS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                        {isAr ? 'ملاحظات الوصول (اختياري)' : 'Villa or Entrance Note (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={addressNotes}
                        onChange={(e) => setAddressNotes(e.target.value)}
                        placeholder={isAr ? 'مثال: فيلا ١٤، مدخل النساء' : 'e.g. Villa 14, ladies entrance'}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-6 border-t border-[#EFE2DC]">
                <div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {isAr ? 'اختاري خبيرتكِ المفضلة' : 'Select Your Master Artist'}
                  </h3>
                  <p className="text-xs text-[#5F4E54] mt-0.5">
                    {isAr
                      ? 'توافر الخبيرات محدّث مباشرةً لدى استقبال الصالون.'
                      : 'Real-time artist availability updated continuously by salon reception.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setSpecialistId('any')}
                    className={`p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                      specialistId === 'any'
                        ? 'bg-[#EFE2DC] border-[#C69C53]'
                        : 'bg-[#FAF7F4] border-[#E4D5CD] hover:border-[#C69C53]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-14 rounded-t-full rounded-b-lg bg-[#1F171A] text-[#C69C53] border border-[#C69C53]/45 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1F171A]">
                          {isAr ? 'أي خبيرة متاحة' : 'Any Available Artist'}
                        </p>
                        <p className="text-xs text-[#5F4E54]">
                          {isAr ? 'أقرب تعيين مؤكد تلقائياً' : 'Fastest confirmed assignment'}
                        </p>
                      </div>
                    </div>
                  </button>

                  {availableSpecialists.map((spec) => {
                    const active = specialistId === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => setSpecialistId(spec.id)}
                        className={`p-4 rounded-xl border text-start transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EFE2DC] border-[#C69C53]'
                            : 'bg-[#FAF7F4] border-[#E4D5CD] hover:border-[#C69C53]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <SpecialistPortrait
                            variant={spec.portraitVariant}
                            initials={spec.initials[lang]}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1F171A] truncate">
                              {spec.name[lang]}
                            </p>
                            <p className="text-xs text-[#5F4E54] truncate">{spec.role[lang]}</p>
                            <p className="text-[11px] text-[#8E6B28] mt-0.5 tabular-nums">
                              ★ {spec.rating.toFixed(1)} · {formatNumber(spec.experienceYears, lang)}{' '}
                              {isAr ? 'سنوات خبرة' : 'yrs exp'}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#EFE2DC]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D8C5BC] text-xs font-medium text-[#1F171A] hover:bg-[#EFE2DC] cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5" />
                  <span>{isAr ? 'السابق' : 'Back'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] cursor-pointer"
                >
                  <span>{isAr ? 'التالي: التاريخ والوقت' : 'Next: Date & Time'}</span>
                  <ForwardArrow className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-editorial text-3xl font-semibold text-[#1F171A]">
                  {isAr ? '٣. اختاري التاريخ والوقت المناسب' : '3. Pick Date & Time Slot'}
                </h2>

                <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x pb-1 sm:grid sm:grid-cols-7 sm:overflow-visible">
                  {days.map((d) => {
                    const active = date === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => setDate(d.iso)}
                        className={`min-w-[78px] sm:min-w-0 min-h-[64px] shrink-0 snap-start p-3 rounded-xl border text-center transition-all active:scale-[0.97] cursor-pointer ${
                          active
                            ? 'bg-[#1F171A] text-[#FAF7F4] border-[#1F171A]'
                            : 'bg-[#FAF7F4] text-[#1F171A] border-[#E4D5CD] hover:border-[#C69C53]'
                        }`}
                      >
                        <p className={`text-[11px] ${active ? 'text-[#C69C53]' : 'text-[#5F4E54]'}`}>
                          {d.dayLabel}
                        </p>
                        <p className="text-xs font-semibold mt-1 tabular-nums">{d.numLabel}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="max-w-xs">
                  <label className="block text-xs text-[#5F4E54] mb-1">
                    {isAr ? 'أو اختاري تاريخاً محدداً:' : 'Or choose another date:'}
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A] tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#EFE2DC]">
                <p className="text-xs font-semibold text-[#8E6B28]">
                  {isAr ? 'الأوقات المتاحة (بتوقيت المدينة المنورة)' : 'Available Time Slots (Madinah Time)'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const active = timeSlotId === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setTimeSlotId(slot.id)}
                        className={`min-h-[46px] py-2.5 px-3 rounded-lg border text-xs font-medium tabular-nums transition-all active:scale-[0.98] cursor-pointer ${
                          active
                            ? 'bg-[#1F171A] text-[#FAF7F4] border-[#1F171A]'
                            : 'bg-[#FAF7F4] text-[#1F171A] border-[#E4D5CD] hover:border-[#C69C53]'
                        }`}
                      >
                        {slot[lang]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#EFE2DC]">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D8C5BC] text-xs font-medium text-[#1F171A] hover:bg-[#EFE2DC] cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5" />
                  <span>{isAr ? 'السابق' : 'Back'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] cursor-pointer"
                >
                  <span>{isAr ? 'التالي: بيانات التواصل' : 'Next: Guest Details'}</span>
                  <ForwardArrow className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <form id="booking-confirm-form" onSubmit={handleConfirmBooking} className="space-y-6">
              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#1F171A]">
                  {isAr ? '٤. أدخلي بياناتكِ لتأكيد الحجز' : '4. Guest Details & Instant Confirmation'}
                </h2>
                <p className="text-sm text-[#5F4E54] mt-1">
                  {isAr
                    ? 'سنرسل لكِ تأكيداً فورياً وتنبيهات جاهزية الجناح أو وصول الخبيرة عبر البريد الإلكتروني.'
                    : 'Receive instant booking confirmation and live suite-ready or arrival alerts via automated email.'}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={isAr ? 'مثال: ريم العتيبي' : 'e.g. Reem Al-Otaibi'}
                    className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-[#FAF7F4] border border-[#D8C5BC] text-sm text-[#1F171A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                      {isAr ? 'رقم الجوال السعودي' : 'Saudi Mobile Number'}
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder={isAr ? '٠٥XXXXXXXX' : '05XXXXXXXX'}
                      className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-[#FAF7F4] border border-[#D8C5BC] text-sm text-[#1F171A] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                      {isAr ? 'البريد الإلكتروني للإشعارات المباشرة' : 'Email Address for Live Alerts'}
                    </label>
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      enterKeyHint="done"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder={isAr ? 'البريد الإلكتروني' : 'guest@example.com'}
                      className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-[#FAF7F4] border border-[#D8C5BC] text-sm text-[#1F171A]"
                    />
                  </div>
                </div>
              </div>

              {error && <p className="text-xs font-medium text-red-700">{error}</p>}

              <div className="hidden lg:flex items-center justify-between pt-4 border-t border-[#EFE2DC]">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D8C5BC] text-xs font-medium text-[#1F171A] hover:bg-[#EFE2DC] cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5" />
                  <span>{isAr ? 'السابق' : 'Back'}</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {submitting
                      ? isAr
                        ? 'جاري تأكيد الحجز...'
                        : 'Confirming Booking...'
                      : isAr
                        ? `تأكيد الحجز · ${formatSar(totalSar, lang)}`
                        : `Confirm Reservation · ${formatSar(totalSar, lang)}`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sticky Reservation Summary */}
        <aside className="lg:col-span-4 bg-[#EFE2DC] border border-[#C69C53]/35 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-semibold text-[#8E6B28]">
              {isAr ? 'ملخص حقيبة جمالكِ' : 'Reservation Summary'}
            </p>
            <h3 className="font-editorial text-2xl font-semibold text-[#1F171A] mt-0.5">
              {isAr ? 'تفاصيل موعدكِ' : 'Selected Sanctuary Rituals'}
            </h3>
          </div>

          {!hasItems ? (
            <p className="text-xs text-[#5F4E54] py-4 border-y border-[#D8C5BC]">
              {isAr
                ? 'لم تختاري أي خدمة بعد. أضيفي من القائمة لبدء الحجز.'
                : 'No rituals selected yet. Add one or more services to begin.'}
            </p>
          ) : (
            <ul className="divide-y divide-[#D8C5BC] border-y border-[#D8C5BC] text-xs">
              {selectedServices.map((s) => (
                <li key={s.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1F171A]">{s.name[lang]}</p>
                    <p className="text-[#5F4E54] mt-0.5 tabular-nums">
                      {formatDuration(s.durationMins, lang)}
                    </p>
                  </div>
                  <span className="font-semibold text-[#1F171A] tabular-nums shrink-0">
                    {formatSar(s.priceSar, lang)}
                  </span>
                </li>
              ))}
              {selectedProductList.map(({ product, qty }) => (
                <li key={product.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1F171A]">
                      {product.name[lang]} ×{formatNumber(qty, lang)}
                    </p>
                    <p className="text-[#5F4E54] mt-0.5">
                      {isAr ? 'منتج عناية منزلية' : 'Home-Care Product'}
                    </p>
                  </div>
                  <span className="font-semibold text-[#1F171A] tabular-nums shrink-0">
                    {formatSar(product.priceSar * qty, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 text-xs text-[#5F4E54]">
            <div className="flex justify-between">
              <span>{isAr ? 'الموقع' : 'Location'}</span>
              <span className="font-semibold text-[#1F171A]">
                {location === 'home_service'
                  ? isAr
                    ? 'الخدمة المنزلية الخاصة'
                    : 'Private Home Service'
                  : isAr
                    ? 'جناح الصالون (سلطانة)'
                    : 'In-Salon (Al-Sultana)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{isAr ? 'الموعد' : 'Date & Time'}</span>
              <span className="font-semibold text-[#1F171A] tabular-nums">
                {date} · {formatTimeSlot(timeSlotId, lang)}
              </span>
            </div>
            {totalDuration > 0 && (
              <div className="flex justify-between">
                <span>{isAr ? 'إجمالي المدة' : 'Session Duration'}</span>
                <span className="font-semibold text-[#1F171A] tabular-nums">
                  {formatDuration(totalDuration, lang)}
                </span>
              </div>
            )}
            {homeFee > 0 && (
              <div className="flex justify-between">
                <span>{isAr ? 'رسوم الزيارة المنزلية بالمدينة' : 'Madinah Home Dispatch Fee'}</span>
                <span className="font-semibold text-[#1F171A] tabular-nums">
                  {formatSar(homeFee, lang)}
                </span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#C69C53]/45 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-[#1F171A]">
              {isAr ? 'الإجمالي المستحق' : 'Total Due'}
            </span>
            <span className="font-editorial text-3xl font-bold text-[#1F171A] tabular-nums">
              {formatSar(totalSar, lang)}
            </span>
          </div>
          <p className="text-[11px] text-[#5F4E54]">
            {isAr
              ? 'الدفع عند الوصول بمدى أو البطاقة أو الدفع الإلكتروني في الصالون أو المنزل.'
              : 'Pay upon arrival by Mada, card, or digital wallet at the sanctuary or home.'}
          </p>
        </aside>
      </div>

      {/* Sticky Thumb-Zone Mobile Booking Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF7F4]/95 backdrop-blur-md border-t border-[#C69C53]/45 px-4 pt-3 pb-safe shadow-[0_-10px_28px_-14px_rgba(31,23,26,0.22)]">
        <div className="flex items-center justify-between gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              aria-label={isAr ? 'الخطوة السابقة' : 'Previous step'}
              className="min-w-[46px] min-h-[48px] rounded-xl border border-[#D8C5BC] bg-white text-[#1F171A] flex items-center justify-center active:scale-[0.97] cursor-pointer shrink-0"
            >
              <BackArrow className="w-4 h-4" />
            </button>
          )}

          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-[#5F4E54] truncate tabular-nums">
              {totalDuration > 0
                ? formatDuration(totalDuration, lang)
                : isAr
                  ? 'الإجمالي المستحق'
                  : 'Total Due'}
            </p>
            <p className="font-editorial text-xl font-bold text-[#1F171A] leading-tight tabular-nums">
              {formatSar(totalSar, lang)}
            </p>
          </div>

          {step < 4 ? (
            <button
              type="button"
              disabled={step === 1 && !hasItems}
              onClick={() => {
                setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[48px] px-5 rounded-xl bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow active:scale-[0.98] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {step === 1
                  ? isAr
                    ? 'التالي: الموقع'
                    : 'Next: Location'
                  : step === 2
                    ? isAr
                      ? 'التالي: الموعد'
                      : 'Next: Time'
                    : isAr
                      ? 'التالي: بياناتكِ'
                      : 'Next: Details'}
              </span>
              <ForwardArrow className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              form="booking-confirm-form"
              disabled={submitting}
              className="min-h-[48px] px-5 rounded-xl bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow active:scale-[0.98] disabled:opacity-60 inline-flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting
                ? isAr
                  ? 'جاري التأكيد...'
                  : 'Confirming...'
                : isAr
                  ? 'تأكيد الحجز الآن'
                  : 'Confirm Booking'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * Animated Luxury HungerStation-Style Live Appointment & Home-Service Tracker
 * ============================================================================ */

interface LiveTrackerProps {
  booking: Booking;
  lang: Language;
  salonWhatsApp: string;
  onBackToSalon: () => void;
}

const STAGE_ORDER: BookingStatus[] = [
  'confirmed',
  'preparing',
  'ready_or_en_route',
  'completed',
];

export function LiveTrackerView({
  booking,
  lang,
  salonWhatsApp,
  onBackToSalon,
}: LiveTrackerProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const [summaryCopied, setSummaryCopied] = useState(false);
  const isHome = booking.location === 'home_service';
  const currentIdx = STAGE_ORDER.indexOf(booking.status);
  const progressPercent = currentIdx < 0 ? 12 : ((currentIdx + 1) / STAGE_ORDER.length) * 100;
  const displayClientName = booking.clientNameLocalized?.[lang] || booking.clientName;
  const displayDistrict =
    booking.madinahDistrictLocalized?.[lang] || (isAr ? 'المدينة المنورة' : 'Madinah');

  const stages = [
    {
      key: 'confirmed' as const,
      icon: CheckCircle2,
      title: isAr ? '١. تم تأكيد الحجز' : '1. Booking Confirmed',
      desc: isAr
        ? 'تم تثبيت الموعد وإرسال التأكيد الفوري إلى بريدكِ.'
        : 'Reservation confirmed and instant confirmation email dispatched.',
    },
    {
      key: 'preparing' as const,
      icon: UserCheck,
      title: isAr ? '٢. تجهيز الجناح وتعيين الخبيرة' : '2. Suite Prepared & Artist Assigned',
      desc: isAr
        ? `الخبيرة ${booking.specialistName.ar} تقوم بتعقيم الأدوات وتجهيز الجلسة.`
        : `${booking.specialistName.en} is sterilizing tools and preparing botanicals.`,
    },
    {
      key: 'ready_or_en_route' as const,
      icon: isHome ? Car : Sparkles,
      title: isHome
        ? isAr
          ? '٣. خبيرة التجميل في طريقها إليكِ'
          : '3. Beautician En Route'
        : isAr
          ? '٣. جناحكِ الخاص جاهز لاستقبالكِ'
          : '3. Private Suite Ready for You',
      desc: isHome
        ? isAr
          ? `غادرت الخبيرة متجهة إلى ${displayDistrict} بحقيبة التجميل الكاملة.`
          : `Artist has departed our sanctuary heading to ${displayDistrict}.`
        : isAr
          ? 'جناحكِ المغلق في حي سلطانة جاهز الآن مع ضيافة القهوة السعودية.'
          : 'Your private suite in Al-Sultana is warm and ready with Saudi coffee.',
    },
    {
      key: 'completed' as const,
      icon: Check,
      title: isAr ? '٤. اكتملت الخدمة بنجاح' : '4. Service Completed',
      desc: isAr
        ? 'نتمنى لكِ إطلالة ساحرة! تم إرسال رسالة الشكر ورابط التقييم.'
        : 'Thank you for visiting Layan—review invitation sent to your inbox.',
    },
  ];

  function handleDownloadCalendar() {
    const cleanDate = booking.date.replace(/-/g, '');
    const title = isAr
      ? `موعد صالون ليان للتجميل (${booking.referenceCode})`
      : `Layan Beauty Lounge Appointment (${booking.referenceCode})`;
    const loc = isHome
      ? isAr
        ? `الخدمة المنزلية الخاصة - ${displayDistrict}`
        : `Private Home Service - ${displayDistrict}`
      : isAr
        ? 'صالون ليان للتجميل، حي سلطانة، المدينة المنورة'
        : 'Layan Beauty Lounge, Al-Sultana, Madinah, Saudi Arabia';
    const desc = booking.items.map((i) => i.name[lang]).join(', ');

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Layan Beauty Lounge//Madinah//EN',
      'BEGIN:VEVENT',
      `UID:${booking.referenceCode}@layanbeauty.sa`,
      `DTSTART:${cleanDate}T120000Z`,
      `DTEND:${cleanDate}T140000Z`,
      `SUMMARY:${title}`,
      `LOCATION:${loc}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Layan-${booking.referenceCode}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const whatsappSummaryPlain = isAr
    ? [
        `ملخص حجز صالون ليان للتجميل — المدينة المنورة`,
        `رقم الحجز: ${booking.referenceCode}`,
        `الضيفة: ${displayClientName}`,
        `التاريخ والوقت: ${booking.date} · ${formatTimeSlot(booking.timeSlotId, 'ar')}`,
        `الموقع: ${isHome ? `الخدمة المنزلية (${displayDistrict})` : 'فرع سلطانة، المدينة المنورة'}`,
        `الخبيرة: ${booking.specialistName.ar}`,
        `الخدمات:`,
        ...booking.items.map(
          (i) =>
            `• ${i.name.ar}${i.quantity > 1 ? ` ×${formatNumber(i.quantity, 'ar')}` : ''} (${formatSar(i.priceSar * i.quantity, 'ar')})`
        ),
        `الإجمالي: ${formatSar(booking.totalSar, 'ar')}`,
        `الحالة الحالية: ${getStatusLabel(booking.status, booking.location, 'ar')}`,
      ].join('\n')
    : [
        `Layan Beauty Lounge Madinah — Booking Summary`,
        `Reference: ${booking.referenceCode}`,
        `Guest: ${displayClientName}`,
        `Date & Time: ${booking.date} · ${formatTimeSlot(booking.timeSlotId, 'en')}`,
        `Location: ${isHome ? `Private Home Service (${displayDistrict})` : 'Al-Sultana Sanctuary, Madinah'}`,
        `Artist: ${booking.specialistName.en}`,
        `Rituals & Items:`,
        ...booking.items.map(
          (i) =>
            `• ${i.name.en}${i.quantity > 1 ? ` ×${i.quantity}` : ''} (${formatSar(i.priceSar * i.quantity, 'en')})`
        ),
        `Total Due: ${formatSar(booking.totalSar, 'en')}`,
        `Current Status: ${getStatusLabel(booking.status, booking.location, 'en')}`,
      ].join('\n');

  const cleanWhatsAppDigits = salonWhatsApp.replace(/[^\d]/g, '') || '966550004810';
  const whatsappHref = `https://wa.me/${cleanWhatsAppDigits}?text=${encodeURIComponent(whatsappSummaryPlain)}`;

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(whatsappSummaryPlain);
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 2400);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:py-10 space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToSalon}
          className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-medium text-[#5F4E54] hover:text-[#1F171A] cursor-pointer"
        >
          <BackArrow className="w-3.5 h-3.5" />
          <span>{isAr ? 'العودة إلى الصالون' : 'Back to Sanctuary'}</span>
        </button>
      </div>

      <div className="bg-white border border-[#C69C53]/40 rounded-2xl overflow-hidden shadow-lg">
        <div className="bg-[#1F171A] text-[#FAF7F4] p-6 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#C69C53]">
              {isHome
                ? isAr
                  ? 'تتبّع مباشر للخدمة المنزلية الخاصة — المدينة المنورة'
                  : 'Live Private Home-Service Tracker — Madinah'
                : isAr
                  ? 'تتبّع مباشر لحجز الصالون — حي سلطانة'
                  : 'Live In-Salon Sanctuary Tracker — Al-Sultana'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FAF7F4]">
              {getStatusLabel(booking.status, booking.location, lang)}
            </h1>
            <p className="text-xs text-[#EFE2DC]/80">
              {isAr
                ? 'متزامن لحظياً مع استقبال الصالون وإشعارات البريد التلقائية'
                : 'Synced in real time with salon reception and automated email notifications'}
            </p>
          </div>

          <div className="sm:text-end bg-white/5 border border-[#C69C53]/35 rounded-xl px-5 py-3.5 shrink-0">
            <p className="text-[11px] text-[#EFE2DC]/75">
              {isAr ? 'رقم مرجع الحجز' : 'Booking Reference'}
            </p>
            <p className="font-mono text-xl font-bold text-[#C69C53] tracking-wider tabular-nums">
              {booking.referenceCode}
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Animated Satin Gold Progress Track */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#5F4E54]">
              <span>{isAr ? 'تقدّم حالة الموعد' : 'Live Ritual Progress'}</span>
              <span className="font-semibold text-[#8E6B28] tabular-nums">
                {formatNumber(Math.round(progressPercent), lang)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EFE2DC] overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: progressPercent / 100 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className={`h-full w-full bg-gradient-to-r from-[#8E6B28] via-[#C69C53] to-[#DFBC7A] ${
                  isAr ? 'origin-right' : 'origin-left'
                }`}
              />
            </div>
          </div>

          {booking.status === 'rescheduled' && (
            <div className="p-4 rounded-xl bg-[#EFE2DC] border border-[#C69C53] text-sm text-[#1F171A]">
              {isAr
                ? `تمت إعادة جدولة هذا الموعد إلى تاريخ ${booking.date} الساعة ${formatTimeSlot(booking.timeSlotId, 'ar')}.`
                : `This appointment has been rescheduled to ${booking.date} at ${formatTimeSlot(booking.timeSlotId, 'en')}.`}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {stages.map((stage, idx) => {
              const StageIcon = stage.icon;
              const isCompleted = currentIdx >= idx;
              const isCurrent = currentIdx === idx;
              return (
                <motion.div
                  key={stage.key}
                  initial={{ opacity: 0.7, y: 6 }}
                  animate={{ opacity: isCompleted ? 1 : 0.52, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className={`p-4 rounded-xl border transition-colors ${
                    isCurrent
                      ? 'bg-[#EFE2DC] border-[#C69C53]'
                      : isCompleted
                        ? 'bg-[#FAF7F4] border-[#D8C5BC]'
                        : 'bg-white border-[#EFE2DC]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        isCurrent
                          ? 'bg-[#1F171A] text-[#C69C53]'
                          : isCompleted
                            ? 'bg-[#C69C53]/20 text-[#8E6B28]'
                            : 'bg-[#FAF7F4] text-[#5F4E54]'
                      }`}
                    >
                      <StageIcon className="w-4 h-4" />
                    </div>
                    {isCurrent && (
                      <span className="text-[11px] font-semibold text-[#8E6B28]">
                        {isAr ? 'المرحلة الحالية' : 'Active Now'}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#1F171A] leading-snug">{stage.title}</p>
                  <p className="text-xs text-[#5F4E54] mt-1 leading-relaxed">{stage.desc}</p>
                </motion.div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#EFE2DC]">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#8E6B28]">
                {isAr ? 'معلومات الموعد والضيفة' : 'Appointment Details'}
              </p>
              <div className="space-y-2 text-xs">
                <p className="flex items-center justify-between py-1.5 border-b border-[#EFE2DC]">
                  <span className="text-[#5F4E54]">{isAr ? 'الاسم' : 'Guest'}</span>
                  <span className="font-semibold text-[#1F171A]">{displayClientName}</span>
                </p>
                <p className="flex items-center justify-between py-1.5 border-b border-[#EFE2DC]">
                  <span className="text-[#5F4E54]">
                    {isAr ? 'الخبيرة المعيّنة' : 'Assigned Artist'}
                  </span>
                  <span className="font-semibold text-[#1F171A]">{booking.specialistName[lang]}</span>
                </p>
                <p className="flex items-center justify-between py-1.5 border-b border-[#EFE2DC]">
                  <span className="text-[#5F4E54] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {isAr ? 'التاريخ والوقت' : 'Date & Time'}
                  </span>
                  <span className="font-semibold text-[#1F171A] tabular-nums">
                    {booking.date} · {formatTimeSlot(booking.timeSlotId, lang)}
                  </span>
                </p>
                <p className="flex items-center justify-between py-1.5 border-b border-[#EFE2DC]">
                  <span className="text-[#5F4E54] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {isAr ? 'الموقع' : 'Location'}
                  </span>
                  <span className="font-semibold text-[#1F171A]">
                    {isHome
                      ? displayDistrict
                      : isAr
                        ? 'فرع سلطانة، المدينة المنورة'
                        : 'Al-Sultana Sanctuary, Madinah'}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#8E6B28]">
                {isAr ? 'الخدمات والمنتجات المحجوزة' : 'Booked Rituals & Items'}
              </p>
              <ul className="divide-y divide-[#EFE2DC] text-xs">
                {booking.items.map((item, idx) => (
                  <li key={`${item.id}-${idx}`} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#1F171A] font-medium">
                      {item.name[lang]}
                      {item.quantity > 1 ? ` ×${formatNumber(item.quantity, lang)}` : ''}
                    </span>
                    <span className="font-semibold text-[#1F171A] tabular-nums">
                      {formatSar(item.priceSar * item.quantity, lang)}
                    </span>
                  </li>
                ))}
                {booking.homeServiceFeeSar > 0 && (
                  <li className="py-2 flex items-center justify-between gap-2 text-[#5F4E54]">
                    <span>{isAr ? 'رسوم الخدمة المنزلية الخاصة' : 'Private Home Dispatch Fee'}</span>
                    <span className="font-semibold text-[#1F171A] tabular-nums">
                      {formatSar(booking.homeServiceFeeSar, lang)}
                    </span>
                  </li>
                )}
              </ul>
              <div className="pt-2 border-t border-[#D8C5BC] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1F171A] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#8E6B28]" />
                  {formatDuration(booking.totalDurationMins, lang)}
                </span>
                <span className="font-editorial text-2xl font-bold text-[#1F171A] tabular-nums">
                  {formatSar(booking.totalSar, lang)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#EFE2DC] flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow hover:bg-[#D5AE69] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {isAr ? 'إرسال ملخص حجزي إلى واتساب' : 'Send My Booking Summary to WhatsApp'}
              </span>
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#C69C53]/60 bg-[#FAF7F4] text-[#1F171A] text-xs font-semibold hover:bg-[#EFE2DC] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              {summaryCopied ? (
                <>
                  <Check className="w-4 h-4 text-[#8E6B28]" />
                  <span>{isAr ? 'تم نسخ الملخص' : 'Summary Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#8E6B28]" />
                  <span>{isAr ? 'نسخ الملخص' : 'Copy Summary'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadCalendar}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1F171A] text-[#FAF7F4] text-xs font-semibold hover:bg-[#31252A] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <CalendarPlus className="w-4 h-4 text-[#C69C53]" />
              <span>{isAr ? 'حفظ الموعد في التقويم' : 'Save to Calendar'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
