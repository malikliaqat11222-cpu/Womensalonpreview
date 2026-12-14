import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import type {
  EmailNotificationPreview,
  HomeCareProduct,
  Language,
  PromotionEvent,
  PublicCatalogState,
  SalonService,
  ServiceCategory,
} from '../types';
import {
  CATEGORY_LABELS,
  formatDuration,
  formatNumber,
  formatSar,
  PROMO_TYPE_LABELS,
  UI_COPY,
} from '../i18n';
import { SafeImage } from './SafeImage';
import { SpecialistPortrait } from './SpecialistPortrait';
import { BeautyBagDrawer } from './BeautyBagDrawer';
import { ReviewsSection } from './ReviewsSection';
import { apiFetch } from '../lib/apiClient';

interface StorefrontProps {
  lang: Language;
  catalog: PublicCatalogState;
  selectedServiceIds: string[];
  selectedProducts: Record<string, number>;
  onToggleService: (serviceId: string) => void;
  onAddProduct: (productId: string) => void;
  onRemoveProduct: (productId: string) => void;
  onBookPackage: (promo: PromotionEvent) => void;
  onBookWithSpecialist: (specialistId: string) => void;
  onProceedToBooking: () => void;
  onTrackByCode: (code: string) => Promise<boolean>;
  onEmailPreview: (preview: EmailNotificationPreview) => void;
  onRefreshCatalog: () => void;
}

const MENU_TABS: Array<ServiceCategory | 'all' | 'products'> = [
  'all',
  'bridal_makeup',
  'hair',
  'hammam_spa',
  'nails',
  'skincare',
  'home_service',
  'products',
];

const HERO_SANCTUARY_IMG = '/src/assets/images/hero_salon_sanctuary_1797174208892.jpg';
const HERO_VOGUE_IMG = '/src/assets/images/hero_vogue_editorial_1797176258742.jpg';

export function Storefront({
  lang,
  catalog,
  selectedServiceIds,
  selectedProducts,
  onToggleService,
  onAddProduct,
  onRemoveProduct,
  onBookPackage,
  onBookWithSpecialist,
  onProceedToBooking,
  onTrackByCode,
  onEmailPreview,
  onRefreshCatalog,
}: StorefrontProps) {
  const isAr = lang === 'ar';
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  const [activeTab, setActiveTab] = useState<ServiceCategory | 'all' | 'products'>('all');
  const [bagOpen, setBagOpen] = useState(false);

  const [trackCode, setTrackCode] = useState('');
  const [trackError, setTrackError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Event RSVP modal state
  const [rsvpPromo, setRsvpPromo] = useState<PromotionEvent | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpEmail, setRsvpEmail] = useState('');
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);

  const visibleServices: SalonService[] =
    activeTab === 'products'
      ? []
      : activeTab === 'all'
        ? catalog.services
        : catalog.services.filter((s) => s.category === activeTab);

  const showProducts = activeTab === 'products' || activeTab === 'all';

  const selectedServiceObjects = catalog.services.filter((s) => selectedServiceIds.includes(s.id));
  const selectedProductEntries = Object.entries(selectedProducts)
    .map(([id, qty]) => {
      const product = catalog.products.find((p) => p.id === id);
      return product && qty > 0 ? { product, qty } : null;
    })
    .filter((entry): entry is { product: HomeCareProduct; qty: number } => Boolean(entry));

  const totalItemsCount =
    selectedServiceObjects.length +
    selectedProductEntries.reduce((sum, item) => sum + item.qty, 0);

  const totalSelectedSar =
    selectedServiceObjects.reduce((sum, s) => sum + s.priceSar, 0) +
    selectedProductEntries.reduce((sum, item) => sum + item.product.priceSar * item.qty, 0);

  const totalSelectedMins = selectedServiceObjects.reduce((sum, s) => sum + s.durationMins, 0);

  async function handleTrackSubmit(e: React.FormEvent, overrideCode?: string) {
    e.preventDefault();
    const codeToTry = (overrideCode ?? trackCode).trim();
    if (!codeToTry) return;
    setTrackError('');
    setTrackingLoading(true);
    const found = await onTrackByCode(codeToTry);
    setTrackingLoading(false);
    if (!found) {
      setTrackError(UI_COPY.trackerLookup.notFound[lang]);
    }
  }

  async function handleRsvpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpPromo) return;
    setRsvpError('');
    setRsvpSubmitting(true);
    try {
      const res = await apiFetch('/api/events/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promotionId: rsvpPromo.id,
          clientName: rsvpName,
          clientPhone: rsvpPhone,
          clientEmail: rsvpEmail,
          guests: rsvpGuests,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRsvpError(data.error || (isAr ? 'تعذر إتمام التسجيل.' : 'Could not complete reservation.'));
      } else {
        setRsvpSuccess(true);
        if (data.emailPreview) {
          onEmailPreview(data.emailPreview);
        }
        onRefreshCatalog();
      }
    } catch {
      setRsvpError(isAr ? 'حدث خطأ في الاتصال، حاولي مرة أخرى.' : 'Network error. Please try again.');
    } finally {
      setRsvpSubmitting(false);
    }
  }

  function closeRsvpModal() {
    setRsvpPromo(null);
    setRsvpSuccess(false);
    setRsvpError('');
    setRsvpName('');
    setRsvpPhone('');
    setRsvpEmail('');
    setRsvpGuests(1);
  }

  return (
    <div className="pb-24 sm:pb-20">
      {/* 1. MAGAZINE-COVER EDITORIAL HERO SECTION */}
      <section className="relative overflow-hidden bg-[#FAF7F4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center lg:min-h-[72vh]">
            {/* Left / Editorial Typography Column */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-7">
              {/* Floating Glass Sanctuary & Google Rating Credential */}
              <div className="inline-flex items-center gap-x-2 px-3 py-1.5 rounded-xl bg-white/85 backdrop-blur-md border border-[#C69C53]/40 shadow-sm text-[11px] sm:text-xs max-w-full">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F171A] whitespace-nowrap">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#8E6B28] shrink-0" />
                  {UI_COPY.hero.glassBadgeTop[lang]}
                </span>
                <span aria-hidden="true" className="text-[#C69C53] shrink-0">·</span>
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1 font-semibold text-[#8E6B28] hover:text-[#1F171A] transition-colors tabular-nums whitespace-nowrap"
                >
                  <Star className="w-3.5 h-3.5 fill-[#C69C53] text-[#C69C53] shrink-0" />
                  {UI_COPY.hero.glassBadgeRating[lang]}
                </a>
              </div>

              <h1 className="font-editorial text-[38px] sm:text-5xl lg:text-[62px] font-semibold text-[#1F171A] leading-[1.08] tracking-tight">
                <span className="block">{UI_COPY.hero.headlineLine1[lang]}</span>
                <span className={`block text-[#8E6B28] ${isAr ? '' : 'italic font-medium'}`}>
                  {UI_COPY.hero.headlineItalic[lang]}
                </span>
                <span className="block">{UI_COPY.hero.headlineLine3[lang]}</span>
              </h1>

              <p className="text-[15px] sm:text-base text-[#5F4E54] leading-relaxed max-w-xl">
                {UI_COPY.hero.subheadline[lang]}
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
                <button
                  type="button"
                  onClick={onProceedToBooking}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>{UI_COPY.hero.primaryCta[lang]}</span>
                  <ForwardArrow className="w-4 h-4" />
                </button>
                <a
                  href="#services"
                  className="min-h-[48px] inline-flex items-center justify-center px-6 py-3.5 rounded-xl border border-[#1F171A]/20 text-[#1F171A] text-sm font-medium hover:bg-[#EFE2DC] active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  {UI_COPY.hero.secondaryCta[lang]}
                </a>
              </div>
            </div>

            {/* Right / Dual Overlapping Arched Vogue Editorial Frames */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl lg:max-w-none pt-2 pb-6 sm:pb-10">
                {/* Main Sculptural Arched Sanctuary Frame */}
                <div className="w-[82%] ms-auto rounded-t-[240px] rounded-b-2xl overflow-hidden border border-[#C69C53]/45 shadow-xl bg-[#EFE2DC] aspect-[4/5] sm:aspect-[4/4.6]">
                  <SafeImage
                    src={HERO_SANCTUARY_IMG}
                    alt={
                      isAr
                        ? 'ملاذ صالون ليان للتجميل الفاخر في المدينة المنورة'
                        : 'Layan Beauty Lounge private women-only sanctuary in Madinah'
                    }
                    fallbackLabel={UI_COPY.brandName[lang]}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Secondary Overlapping Arched Couture Frame */}
                <div className="absolute bottom-0 start-0 w-[44%] sm:w-[42%] rounded-t-[160px] rounded-b-xl overflow-hidden border-2 border-[#FAF7F4] ring-1 ring-[#C69C53]/55 shadow-2xl bg-[#EFE2DC] aspect-[3/4]">
                  <SafeImage
                    src={HERO_VOGUE_IMG}
                    alt={
                      isAr
                        ? 'إطلالة عروس فاخرة بالحرير واللؤلؤ'
                        : 'Haute-couture Arabian bridal veil and pearl editorial study'
                    }
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Floating Glass Atelier Note Card */}
                <div className="hidden sm:block absolute top-8 start-0 max-w-[230px] p-4 rounded-xl bg-[#1F171A]/90 backdrop-blur-md border border-[#C69C53]/45 text-[#FAF7F4] shadow-xl">
                  <p className="text-[11px] font-medium text-[#C69C53]">
                    {isAr ? 'فرع سلطانة · المدينة المنورة' : 'Al-Sultana · Madinah'}
                  </p>
                  <p className="font-editorial text-lg leading-snug mt-1">
                    {isAr
                      ? 'أجنحة مغلقة بالكامل وخدمة منزلية فاخرة'
                      : 'Closed Private Suites & Bespoke Home Atelier'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Editorial Pillars Strip */}
          <div className="mt-14 pt-8 border-t border-[#E4D5CD] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {UI_COPY.highlights.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <p className="font-editorial text-xl font-semibold text-[#1F171A]">
                  {item.title[lang]}
                </p>
                <p className="text-xs text-[#5F4E54] leading-relaxed">{item.detail[lang]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE ARCHED SERVICE MENU & HOME-CARE BOUTIQUE */}
      <section id="services" className="bg-[#FAF7F4] border-t border-[#E4D5CD] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-[#8E6B28]">
                {UI_COPY.menuSection.kicker[lang]}
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1F171A] leading-tight">
                {UI_COPY.menuSection.title[lang]}
              </h2>
              <p className="text-sm text-[#5F4E54] leading-relaxed">
                {UI_COPY.menuSection.subtitle[lang]}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-xs font-medium hover:bg-[#31252A] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <ShoppingBag className="w-4 h-4 text-[#C69C53]" />
              <span>
                {isAr ? 'حقيبة جمالكِ' : 'Your Beauty Bag'} ({formatNumber(totalItemsCount, lang)})
              </span>
            </button>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="tablist"
            aria-label={isAr ? 'تصنيفات الخدمات' : 'Service categories'}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x pb-4 mb-8 sm:mb-10 border-b border-[#E4D5CD] -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {MENU_TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab)}
                  className={`min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 snap-start cursor-pointer ${
                    active
                      ? 'bg-[#1F171A] text-[#FAF7F4]'
                      : 'text-[#5F4E54] hover:text-[#1F171A] hover:bg-[#EFE2DC]'
                  }`}
                >
                  {CATEGORY_LABELS[tab][lang]}
                </button>
              );
            })}
          </div>

          {/* Arched Editorial Service Cards (Every Service Has Its Own Dedicated Photograph) */}
          {visibleServices.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {visibleServices.map((service, idx) => {
                const selected = selectedServiceIds.includes(service.id);
                return (
                  <motion.article
                    key={`${activeTab}-${service.id}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(idx * 0.045, 0.24),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`group relative rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-22px_rgba(31,23,26,0.22),0_0_0_1px_rgba(198,156,83,0.32)] ${
                      selected
                        ? 'bg-[#F6ECE7] border-[#C69C53] shadow-[0_14px_34px_-18px_rgba(198,156,83,0.45)]'
                        : 'bg-white border-[#E4D5CD] hover:border-[#C69C53]'
                    }`}
                  >
                    {/* Refined Top Satin-Gold Hairline Shimmer */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 inset-x-10 h-px bg-gradient-to-r from-transparent via-[#C69C53] to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    />
                    {/* Delicate Nested Gold Editorial Frame Accent */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-[6px] rounded-[13px] border transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        selected
                          ? 'border-[#C69C53]/40 opacity-100'
                          : 'border-[#C69C53]/35 opacity-0 group-hover:opacity-100'
                      }`}
                    />

                    <div className="relative space-y-5">
                      {/* Sculptural Arched Image Frame */}
                      <div
                        className={`relative aspect-[4/3] w-full rounded-t-[140px] rounded-b-xl overflow-hidden bg-[#EFE2DC] border transition-colors duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          selected
                            ? 'border-[#C69C53]/75'
                            : 'border-[#C69C53]/25 group-hover:border-[#C69C53]/80'
                        }`}
                      >
                        <SafeImage
                          src={service.imageUrl}
                          alt={service.name[lang]}
                          className="w-full h-full object-cover will-change-transform transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                        />
                        {/* Subtle Champagne-Gold Editorial Veil on Hover */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#C69C53]/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        />
                        {/* Inner Silk-Gold Hairline Arch Ring */}
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-[5px] rounded-t-[135px] rounded-b-lg border border-[#FAF7F4]/50 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            selected ? 'opacity-90' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        />
                        {/* Bottom Scrim & Metadata Strip */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1F171A]/65 via-[#1F171A]/20 to-transparent opacity-85 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                        <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-[11px] font-medium text-[#FAF7F4] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#C69C53]" />
                            {formatDuration(service.durationMins, lang)}
                          </span>
                          <span className="opacity-90 group-hover:opacity-100 transition-opacity duration-300">
                            {service.isHomeEligible
                              ? UI_COPY.menuSection.homeEligible[lang]
                              : UI_COPY.menuSection.salonOnly[lang]}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 px-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F4E54]">
                          <span className="transition-colors duration-300 group-hover:text-[#8E6B28]">
                            {CATEGORY_LABELS[service.category][lang]}
                          </span>
                          {service.isSpecialOffer && (
                            <>
                              <span aria-hidden="true" className="text-[#C69C53]">·</span>
                              <span className="font-semibold text-[#8E6B28]">
                                {service.offerLabel?.[lang] || (isAr ? 'عرض خاص' : 'Signature Offer')}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="font-editorial text-2xl font-semibold text-[#1F171A] leading-snug transition-colors duration-300 group-hover:text-[#31252A]">
                          {service.name[lang]}
                        </h3>

                        <p className="text-sm text-[#5F4E54] leading-relaxed">
                          {service.description[lang]}
                        </p>
                      </div>
                    </div>

                    <div className="relative pt-4 px-1 border-t border-[#EFE2DC] flex items-center justify-between gap-3">
                      {/* Hover Fade-In Satin-Gold Hairline Divider */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -top-px inset-x-1 h-px bg-gradient-to-r from-transparent via-[#C69C53]/80 to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />

                      <p className="font-editorial text-2xl font-bold text-[#1F171A] tabular-nums">
                        {formatSar(service.priceSar, lang)}
                      </p>

                      <button
                        type="button"
                        onClick={() => onToggleService(service.id)}
                        className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#1F171A] text-[#FAF7F4] shadow-sm'
                            : 'bg-[#EFE2DC] text-[#1F171A] group-hover:bg-[#C69C53] group-hover:text-[#1F171A] group-hover:shadow-[0_10px_24px_-10px_rgba(198,156,83,0.65)]'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#C69C53]" />
                            <span>{UI_COPY.menuSection.inBag[lang]}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-90" />
                            <span>{UI_COPY.menuSection.addToBag[lang]}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Home-Care Beauty Boutique Products */}
          {showProducts && catalog.products.length > 0 && (
            <div className={visibleServices.length > 0 ? 'mt-16 pt-14 border-t border-[#E4D5CD]' : ''}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs font-semibold text-[#8E6B28]">
                    {isAr ? 'متجر العناية المنزلية' : 'Take-Home Sanctuary Boutique'}
                  </p>
                  <h3 className="font-editorial text-3xl font-semibold text-[#1F171A] mt-1">
                    {isAr ? 'منتجات ليان للعناية المنزلية' : 'Layan Home-Care Beauty Products'}
                  </h3>
                </div>
                <p className="text-xs text-[#5F4E54]">
                  {isAr
                    ? 'أضيفيها لحقيبة جمالكِ واستلميها أثناء الزيارة أو مع الخدمة المنزلية'
                    : 'Bundle with your sanctuary visit or private Madinah home service'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                {catalog.products.map((product, idx) => {
                  const qty = selectedProducts[product.id] || 0;
                  const inBag = qty > 0;
                  return (
                    <motion.article
                      key={`${activeTab}-${product.id}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.45,
                        delay: Math.min(idx * 0.05, 0.2),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`group relative rounded-2xl border overflow-hidden flex flex-col transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 hover:shadow-[0_22px_48px_-22px_rgba(31,23,26,0.22),0_0_0_1px_rgba(198,156,83,0.32)] ${
                        inBag
                          ? 'bg-[#F6ECE7] border-[#C69C53]'
                          : 'bg-white border-[#E4D5CD] hover:border-[#C69C53]'
                      }`}
                    >
                      {/* Top Satin-Gold Hairline Shimmer */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-0 inset-x-10 z-10 h-px bg-gradient-to-r from-transparent via-[#C69C53] to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          inBag ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />

                      <div className="relative aspect-[4/3] bg-[#EFE2DC] overflow-hidden border-b border-[#EFE2DC] group-hover:border-[#C69C53]/45 transition-colors duration-500">
                        <SafeImage
                          src={product.imageUrl}
                          alt={product.name[lang]}
                          className="w-full h-full object-cover will-change-transform transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F171A]/25 via-transparent to-[#C69C53]/12 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-lg border border-[#FAF7F4]/45 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                        />
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <p className="text-xs text-[#5F4E54] transition-colors duration-300 group-hover:text-[#8E6B28]">
                            {isAr ? 'منتج منزلي فاخر' : 'Home-Care Ritual'} · {product.size[lang]}
                          </p>
                          <h4 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                            {product.name[lang]}
                          </h4>
                          <p className="text-xs text-[#5F4E54] leading-relaxed">
                            {product.subtitle[lang]}
                          </p>
                        </div>

                        <div className="relative pt-3 border-t border-[#EFE2DC] flex items-center justify-between gap-3">
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-px inset-x-0 h-px bg-gradient-to-r from-transparent via-[#C69C53]/75 to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              inBag ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          />
                          <span className="font-editorial text-xl font-bold text-[#1F171A] tabular-nums">
                            {formatSar(product.priceSar, lang)}
                          </span>
                          {qty > 0 ? (
                            <div className="inline-flex items-center gap-1 bg-[#EFE2DC] border border-[#C69C53]/40 rounded-lg p-1">
                              <button
                                type="button"
                                onClick={() => onRemoveProduct(product.id)}
                                className="w-8 h-8 rounded-md text-sm font-semibold text-[#1F171A] flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
                                aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                              >
                                −
                              </button>
                              <span className="text-xs font-semibold tabular-nums px-1.5">
                                {formatNumber(qty, lang)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onAddProduct(product.id)}
                                className="w-8 h-8 rounded-md text-sm font-semibold text-[#1F171A] flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
                                aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddProduct(product.id)}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EFE2DC] text-[#1F171A] text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] group-hover:bg-[#C69C53] group-hover:shadow-[0_10px_24px_-10px_rgba(198,156,83,0.65)] cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-90" />
                              <span>{isAr ? 'أضيفي للحقيبة' : 'Add to Bag'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. SCULPTURAL CHAMPAGNE-BLUSH SECTION: BRIDAL PACKAGES & SALON EVENTS */}
      <section id="packages" className="bg-[#EFE2DC] border-y border-[#E4D5CD] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-semibold text-[#8E6B28]">
              {UI_COPY.offersSection.kicker[lang]}
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1F171A] leading-tight">
              {UI_COPY.offersSection.title[lang]}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {catalog.promotions.map((promo) => {
              const isEvent = promo.type === 'event';
              const hasLinkedServices =
                !isEvent && promo.linkedServiceIds && promo.linkedServiceIds.length > 0;
              return (
                <article
                  key={promo.id}
                  className="bg-[#FAF7F4] border border-[#C69C53]/35 rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#E4D5CD]">
                    <SafeImage
                      src={promo.imageUrl}
                      alt={promo.title[lang]}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#8E6B28] font-semibold">
                        <span>{PROMO_TYPE_LABELS[promo.type][lang]}</span>
                        {promo.discountNote && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{promo.discountNote[lang]}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-editorial text-2xl font-semibold text-[#1F171A] leading-snug">
                        {promo.title[lang]}
                      </h3>

                      <p className="text-xs font-medium text-[#5F4E54]">{promo.subtitle[lang]}</p>

                      <p className="text-sm text-[#5F4E54] leading-relaxed">
                        {promo.description[lang]}
                      </p>

                      {promo.eventDate && (
                        <div className="flex items-center gap-1.5 text-xs text-[#1F171A] font-medium pt-1">
                          <Calendar className="w-3.5 h-3.5 text-[#8E6B28] shrink-0" />
                          <span>{promo.eventDate[lang]}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#E4D5CD] space-y-3">
                      <div className="flex items-baseline justify-between gap-2 tabular-nums">
                        <div className="flex items-baseline gap-2">
                          {promo.priceSar !== undefined && (
                            <span className="font-editorial text-2xl font-bold text-[#1F171A]">
                              {formatSar(promo.priceSar, lang)}
                            </span>
                          )}
                          {promo.originalPriceSar && (
                            <span className="text-xs text-[#5F4E54] line-through">
                              {formatSar(promo.originalPriceSar, lang)}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#5F4E54]">
                          {formatNumber(promo.rsvpCount, lang)}{' '}
                          {UI_COPY.offersSection.guestsReserved[lang]}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {hasLinkedServices && (
                          <button
                            type="button"
                            onClick={() => onBookPackage(promo)}
                            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>{UI_COPY.offersSection.bookPackage[lang]}</span>
                            <ForwardArrow className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRsvpPromo(promo)}
                          className={`${
                            hasLinkedServices
                              ? 'px-3.5 py-2.5 border border-[#1F171A]/20 text-[#1F171A] hover:bg-[#EFE2DC]'
                              : 'flex-1 px-4 py-2.5 bg-[#1F171A] text-[#FAF7F4] hover:bg-[#31252A]'
                          } inline-flex items-center justify-center rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap`}
                        >
                          {isEvent
                            ? UI_COPY.offersSection.rsvpEvent[lang]
                            : UI_COPY.offersSection.claimOffer[lang]}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. MEET OUR MASTER FEMALE SPECIALISTS (INDIVIDUAL ARCHED PORTRAITS) */}
      <section id="specialists" className="bg-[#FAF7F4] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12 space-y-2">
            <p className="text-xs font-semibold text-[#8E6B28]">
              {UI_COPY.specialistsSection.kicker[lang]}
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1F171A] leading-tight">
              {UI_COPY.specialistsSection.title[lang]}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {catalog.specialists.map((spec) => (
              <article
                key={spec.id}
                className="bg-white border border-[#E4D5CD] rounded-2xl p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <SpecialistPortrait
                    variant={spec.portraitVariant}
                    initials={spec.initials[lang]}
                    size="lg"
                  />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="font-semibold text-[#8E6B28]">
                        ★ {spec.rating.toFixed(1)} · {formatNumber(spec.experienceYears, lang)}{' '}
                        {UI_COPY.specialistsSection.yearsExperience[lang]}
                      </span>
                    </div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                      {spec.name[lang]}
                    </h3>
                    <p className="text-xs font-medium text-[#5F4E54]">{spec.role[lang]}</p>
                    <p className="text-xs text-[#5F4E54] leading-relaxed pt-1">
                      {spec.specialty[lang]}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EFE2DC] space-y-3">
                  <p className="font-editorial text-sm italic text-[#5F4E54] leading-snug">
                    &ldquo;{spec.signatureQuote[lang]}&rdquo;
                  </p>
                  <button
                    type="button"
                    disabled={!spec.available}
                    onClick={() => onBookWithSpecialist(spec.id)}
                    className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      spec.available
                        ? 'bg-[#1F171A] text-[#FAF7F4] hover:bg-[#31252A] cursor-pointer'
                        : 'bg-[#EFE2DC] text-[#5F4E54] cursor-not-allowed'
                    }`}
                  >
                    {spec.available
                      ? UI_COPY.specialistsSection.bookWithArtist[lang]
                      : UI_COPY.specialistsSection.offDuty[lang]}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LOOKBOOK & VERIFIED MADINAH REVIEWS */}
      <section id="lookbook" className="bg-[#EFE2DC] border-y border-[#E4D5CD] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#8E6B28]">
              {UI_COPY.lookbookSection.kicker[lang]}
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1F171A]">
              {UI_COPY.lookbookSection.title[lang]}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {catalog.lookbook.map((item) => (
              <article
                key={item.id}
                className="bg-[#FAF7F4] border border-[#E4D5CD] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#E4D5CD]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title[lang]}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#5F4E54]">
                      {item.category[lang]} · {item.durationLabel[lang]}
                    </p>
                    <h3 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                      {item.title[lang]}
                    </h3>
                  </div>

                  <div className="space-y-1.5 text-xs pt-3 border-t border-[#EFE2DC]">
                    <p className="text-[#5F4E54]">{item.beforeNote[lang]}</p>
                    <p className="text-[#1F171A] font-medium">{item.afterNote[lang]}</p>
                    <p className="text-[11px] text-[#8E6B28] font-medium pt-1">
                      {isAr ? 'بإشراف الخبيرة:' : 'By Artist:'} {item.specialistName[lang]}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div id="reviews" className="scroll-mt-24">
            <ReviewsSection
              lang={lang}
              reviews={catalog.reviews}
              services={catalog.services}
              onReviewAdded={onRefreshCatalog}
            />
          </div>
        </div>
      </section>

      {/* 6. VELVET ESPRESSO-PLUM LIVE TRACKER LOOKUP */}
      <section id="track" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-[#1F171A] text-[#FAF7F4] border border-[#C69C53]/40 rounded-2xl p-7 sm:p-11 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-2.5 max-w-xl">
            <p className="text-xs font-semibold text-[#C69C53]">
              {UI_COPY.trackerLookup.kicker[lang]}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#FAF7F4] leading-snug">
              {UI_COPY.trackerLookup.title[lang]}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-[#EFE2DC]/85">
              <span>{UI_COPY.trackerLookup.trySample[lang]}</span>
              <button
                type="button"
                onClick={(e) => {
                  setTrackCode('LYN-2401');
                  handleTrackSubmit(e, 'LYN-2401');
                }}
                className="underline underline-offset-4 text-[#C69C53] hover:text-white cursor-pointer tabular-nums"
              >
                LYN-2401 ({isAr ? 'جناح الصالون' : 'In-Salon Suite'})
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={(e) => {
                  setTrackCode('LYN-2402');
                  handleTrackSubmit(e, 'LYN-2402');
                }}
                className="underline underline-offset-4 text-[#C69C53] hover:text-white cursor-pointer tabular-nums"
              >
                LYN-2402 ({isAr ? 'الخدمة المنزلية' : 'Home Service'})
              </button>
            </div>
          </div>

          <form onSubmit={handleTrackSubmit} className="w-full lg:w-auto lg:min-w-[400px] space-y-2">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5F4E54] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder={UI_COPY.trackerLookup.placeholder[lang]}
                  className="w-full min-h-[48px] ps-10 pe-3.5 py-3.5 rounded-lg bg-[#FAF7F4] text-[#1F171A] placeholder:text-[#5F4E54]/70 text-sm focus:ring-2 focus:ring-[#C69C53] outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={trackingLoading}
                className="min-h-[48px] px-6 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {trackingLoading
                  ? isAr
                    ? 'جاري البحث...'
                    : 'Checking...'
                  : UI_COPY.trackerLookup.button[lang]}
              </button>
            </div>
            {trackError && <p className="text-xs text-[#EFE2DC]">{trackError}</p>}
          </form>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-[#E4D5CD] bg-[#FAF7F4] pt-10 pb-28 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6 text-xs text-[#5F4E54]">
          <div className="space-y-1.5">
            <p className="font-editorial text-xl font-semibold text-[#1F171A]">
              {UI_COPY.brandName[lang]}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#8E6B28] shrink-0" />
              <span>{UI_COPY.footer.address[lang]}</span>
            </p>
            <p>{UI_COPY.footer.hours[lang]}</p>
          </div>
          <div className="space-y-1.5 md:text-end">
            <p className="font-medium text-[#1F171A]">{UI_COPY.footer.privacy[lang]}</p>
            <p>{UI_COPY.footer.copyright[lang]}</p>
          </div>
        </div>
      </footer>

      {/* Floating Sticky "Your Beauty Bag" Trigger Bar */}
      {totalItemsCount > 0 && (
        <div className="fixed bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-30 pb-[env(safe-area-inset-bottom)]">
          <div className="bg-[#1F171A] text-[#FAF7F4] border border-[#C69C53]/60 rounded-xl shadow-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 sm:gap-4 sm:min-w-[440px]">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="flex items-center gap-2.5 sm:gap-3 min-h-[40px] text-xs sm:text-sm tabular-nums text-start cursor-pointer min-w-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#C69C53]/20 text-[#C69C53] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <span className="truncate">
                <strong className="font-semibold">
                  {isAr ? 'حقيبة جمالكِ' : 'Beauty Bag'} ({formatNumber(totalItemsCount, lang)})
                </strong>
                <span className="text-[#EFE2DC]/75 mx-1.5">·</span>
                {totalSelectedMins > 0 && (
                  <>
                    <span className="text-[#EFE2DC] hidden sm:inline">
                      {formatDuration(totalSelectedMins, lang)}
                    </span>
                    <span className="text-[#EFE2DC]/75 mx-1.5 hidden sm:inline">·</span>
                  </>
                )}
                <span className="font-semibold text-[#C69C53]">
                  {formatSar(totalSelectedSar, lang)}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAr ? 'عرض الحقيبة' : 'Open Bag'}
            </button>
          </div>
        </div>
      )}

      {/* Slide-Over "Your Beauty Bag" Drawer */}
      <BeautyBagDrawer
        open={bagOpen}
        lang={lang}
        services={selectedServiceObjects}
        products={selectedProductEntries}
        onClose={() => setBagOpen(false)}
        onRemoveService={onToggleService}
        onAddProduct={onAddProduct}
        onRemoveProduct={onRemoveProduct}
        onProceedToBooking={onProceedToBooking}
      />

      {/* Event RSVP / Seasonal Offer Modal */}
      {rsvpPromo && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F171A]/65 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FAF7F4] border-t sm:border border-[#C69C53]/45 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="px-5 py-4 sm:px-6 sm:py-5 bg-[#1F171A] text-[#FAF7F4] flex items-center justify-between gap-3 shrink-0">
              <div>
                <p className="text-xs font-medium text-[#C69C53]">
                  {PROMO_TYPE_LABELS[rsvpPromo.type][lang]}
                </p>
                <h3 className="font-editorial text-2xl font-semibold mt-0.5">
                  {rsvpPromo.title[lang]}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeRsvpModal}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="min-w-[44px] min-h-[44px] -me-1 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {rsvpSuccess ? (
              <div className="p-5 sm:p-6 pb-safe sm:pb-6 space-y-4 text-center overflow-y-auto">
                <div className="w-12 h-12 rounded-full bg-[#EFE2DC] border border-[#C69C53] mx-auto flex items-center justify-center text-[#8E6B28]">
                  <Check className="w-5 h-5" />
                </div>
                <h4 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                  {isAr ? 'تم تأكيد تسجيلكِ بنجاح' : 'Your Invitation is Confirmed'}
                </h4>
                <p className="text-sm text-[#5F4E54] leading-relaxed">
                  {isAr
                    ? 'تم إرسال رسالة تأكيد فاخرة إلى بريدكِ الإلكتروني. يسعدنا استقبالكِ في فرع سلطانة بالمدينة المنورة.'
                    : 'A luxury confirmation email has been dispatched to your inbox. We look forward to welcoming you in Al-Sultana, Madinah.'}
                </p>
                <button
                  type="button"
                  onClick={closeRsvpModal}
                  className="w-full min-h-[48px] py-3 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-sm font-medium hover:bg-[#31252A] cursor-pointer"
                >
                  {isAr ? 'العودة إلى الصالون' : 'Return to Sanctuary'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleRsvpSubmit}
                className="p-5 sm:p-6 pb-safe sm:pb-6 space-y-4 overflow-y-auto"
              >
                <div>
                  <label className="block text-xs font-medium text-[#1F171A] mb-1">
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder={isAr ? 'مثال: سارة الحربي' : 'e.g. Sara Al-Harbi'}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#1F171A] mb-1">
                      {isAr ? 'رقم الجوال' : 'Mobile Number'}
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      value={rsvpPhone}
                      onChange={(e) => setRsvpPhone(e.target.value)}
                      placeholder={isAr ? '٠٥XXXXXXXX' : '05XXXXXXXX'}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1F171A] mb-1">
                      {isAr ? 'عدد المقاعد' : 'Guests'}
                    </label>
                    <select
                      value={rsvpGuests}
                      onChange={(e) => setRsvpGuests(Number(e.target.value))}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {formatNumber(n, lang)}{' '}
                          {isAr ? 'ضيفة' : n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F171A] mb-1">
                    {isAr ? 'البريد الإلكتروني لتأكيد الدعوة' : 'Email Address for Confirmation'}
                  </label>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={rsvpEmail}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                    placeholder={isAr ? 'البريد الإلكتروني' : 'guest@example.com'}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm text-[#1F171A]"
                  />
                </div>
                {rsvpError && <p className="text-xs text-red-700">{rsvpError}</p>}
                <button
                  type="submit"
                  disabled={rsvpSubmitting}
                  className="w-full min-h-[48px] py-3 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] transition-all cursor-pointer disabled:opacity-60"
                >
                  {rsvpSubmitting
                    ? isAr
                      ? 'جاري التأكيد...'
                      : 'Confirming...'
                    : isAr
                      ? 'تأكيد الحجز وإرسال الدعوة'
                      : 'Confirm Reservation & Send Email'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
