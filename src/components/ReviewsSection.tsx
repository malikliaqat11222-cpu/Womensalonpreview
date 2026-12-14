import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Maximize2,
  PenLine,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import type { Language, ReviewItem, SalonService, ServiceCategory } from '../types';
import { CATEGORY_LABELS, formatNumber } from '../i18n';
import { SafeImage } from './SafeImage';
import { TestimonialModal } from './TestimonialModal';

interface ReviewsSectionProps {
  lang: Language;
  reviews: ReviewItem[];
  services: SalonService[];
  onReviewAdded: () => void;
}

type VerificationFilter = 'all' | 'google' | 'with_photos';
type StarFilter = 'all' | 5 | 4 | 3;
type SortOption = 'newest' | 'highest' | 'with_photos';

const CATEGORY_OPTIONS: Array<ServiceCategory | 'all'> = [
  'all',
  'bridal_makeup',
  'hair',
  'hammam_spa',
  'nails',
  'skincare',
  'home_service',
];

function BeforeAfterShowcase({
  review,
  lang,
  onExpand,
}: {
  review: ReviewItem;
  lang: Language;
  onExpand: () => void;
}) {
  const isAr = lang === 'ar';
  const hasBoth = Boolean(review.beforePhotoUrl && review.afterPhotoUrl);
  const [viewMode, setViewMode] = useState<'split' | 'before' | 'after'>('split');

  if (!review.beforePhotoUrl && !review.afterPhotoUrl) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8E6B28]">
          <Camera className="w-3.5 h-3.5" />
          <span>{isAr ? 'صور التحوّل الحقيقية' : 'Client Transformation'}</span>
        </span>

        {hasBoth && (
          <div className="inline-flex items-center rounded-md bg-[#EFE2DC] p-0.5 text-[11px]">
            {(['split', 'before', 'after'] as const).map((mode) => {
              const active = viewMode === mode;
              const label =
                mode === 'split'
                  ? isAr
                    ? 'مقارنة'
                    : 'Split'
                  : mode === 'before'
                    ? isAr
                      ? 'قبل'
                      : 'Before'
                    : isAr
                      ? 'بعد'
                      : 'After';
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`min-h-[30px] px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1F171A] text-[#FAF7F4]'
                      : 'text-[#5F4E54] hover:text-[#1F171A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative rounded-xl overflow-hidden border border-[#C69C53]/35 bg-[#EFE2DC] group/photo">
        {hasBoth && viewMode === 'split' ? (
          <div className="grid grid-cols-2 gap-px bg-[#C69C53]/40">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE2DC]">
              <SafeImage
                src={review.beforePhotoUrl!}
                alt={isAr ? `قبل — ${review.author[lang]}` : `Before — ${review.author[lang]}`}
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/photo:scale-[1.04]"
              />
              <span className="absolute bottom-2 start-2 px-2 py-0.5 rounded bg-[#1F171A]/80 text-[#FAF7F4] text-[10px] font-medium">
                {isAr ? 'قبل' : 'Before'}
              </span>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE2DC]">
              <SafeImage
                src={review.afterPhotoUrl!}
                alt={isAr ? `بعد — ${review.author[lang]}` : `After — ${review.author[lang]}`}
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/photo:scale-[1.04]"
              />
              <span className="absolute bottom-2 start-2 px-2 py-0.5 rounded bg-[#C69C53] text-[#1F171A] text-[10px] font-semibold">
                {isAr ? 'بعد' : 'After'}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative aspect-[16/10] overflow-hidden bg-[#EFE2DC]">
            <SafeImage
              src={
                viewMode === 'before'
                  ? review.beforePhotoUrl || review.afterPhotoUrl!
                  : review.afterPhotoUrl || review.beforePhotoUrl!
              }
              alt={review.author[lang]}
              className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/photo:scale-[1.04]"
            />
            <span
              className={`absolute bottom-2.5 start-2.5 px-2.5 py-0.5 rounded text-[10px] font-semibold ${
                viewMode === 'before' || (!review.afterPhotoUrl && review.beforePhotoUrl)
                  ? 'bg-[#1F171A]/80 text-[#FAF7F4]'
                  : 'bg-[#C69C53] text-[#1F171A]'
              }`}
            >
              {viewMode === 'before' || (!review.afterPhotoUrl && review.beforePhotoUrl)
                ? isAr
                  ? 'قبل الجلسة'
                  : 'Before'
                : isAr
                  ? 'بعد الجلسة'
                  : 'After'}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onExpand}
          aria-label={isAr ? 'تكبير صور التحوّل' : 'Expand transformation photos'}
          className="absolute top-2 end-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#1F171A]/75 text-[#FAF7F4] hover:bg-[#1F171A] transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ReviewsSection({
  lang,
  reviews,
  services,
  onReviewAdded,
}: ReviewsSectionProps) {
  const isAr = lang === 'ar';

  const [verificationFilter, setVerificationFilter] = useState<VerificationFilter>('all');
  const [starFilter, setStarFilter] = useState<StarFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<ServiceCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [lightboxReview, setLightboxReview] = useState<ReviewItem | null>(null);

  const stats = useMemo(() => {
    const total = reviews.length;
    const googleCount = reviews.filter((r) => r.verifiedGoogle).length;
    const withPhotosCount = reviews.filter((r) => r.beforePhotoUrl || r.afterPhotoUrl).length;
    const avg =
      total > 0
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
        : '4.9';
    return { total, googleCount, withPhotosCount, avg };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const result = reviews.filter((review) => {
      if (verificationFilter === 'google' && !review.verifiedGoogle) return false;
      if (
        verificationFilter === 'with_photos' &&
        !review.beforePhotoUrl &&
        !review.afterPhotoUrl
      ) {
        return false;
      }
      if (starFilter === 5 && review.rating !== 5) return false;
      if (starFilter === 4 && review.rating !== 4) return false;
      if (starFilter === 3 && review.rating > 3) return false;
      if (categoryFilter !== 'all' && review.category !== categoryFilter) return false;
      return true;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.rating !== a.rating) return b.rating - a.rating;
      } else if (sortBy === 'with_photos') {
        const aHas = a.beforePhotoUrl || a.afterPhotoUrl ? 1 : 0;
        const bHas = b.beforePhotoUrl || b.afterPhotoUrl ? 1 : 0;
        if (bHas !== aHas) return bHas - aHas;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reviews, verificationFilter, starFilter, categoryFilter, sortBy]);

  const hasActiveFilters =
    verificationFilter !== 'all' || starFilter !== 'all' || categoryFilter !== 'all';

  function resetFilters() {
    setVerificationFilter('all');
    setStarFilter('all');
    setCategoryFilter('all');
    setSortBy('newest');
  }

  function renderSourceCredential(review: ReviewItem) {
    if (review.verifiedGoogle) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8E6B28]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#C69C53] shrink-0" />
          <span>{isAr ? 'تقييم جوجل موثّق' : 'Verified Google Review'}</span>
        </span>
      );
    }
    if (review.source === 'verified_visit') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8E6B28]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#C69C53] shrink-0" />
          <span>{isAr ? 'زيارة موثّقة بالصالون' : 'Verified Sanctuary Visit'}</span>
        </span>
      );
    }
    return (
      <span className="text-[11px] font-medium text-[#5F4E54]">
        {isAr ? 'تجربة ضيفة' : 'Guest Testimonial'}
      </span>
    );
  }

  return (
    <div className="space-y-8 pt-6 border-t border-[#C69C53]/30">
      {/* Verified Google Reviews Summary Header & Write Testimonial CTA */}
      <div className="bg-[#FAF7F4] border border-[#C69C53]/40 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex items-baseline gap-2.5 sm:pe-6 sm:border-e border-[#E4D5CD]">
            <span className="font-editorial text-5xl font-bold text-[#1F171A] tabular-nums leading-none">
              {isAr ? formatNumber(Number(stats.avg), 'ar') : stats.avg}
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-0.5 text-[#C69C53]">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="w-3.5 h-3.5 fill-[#C69C53]" />
                ))}
              </div>
              <p className="text-xs font-semibold text-[#8E6B28]">
                {isAr ? 'تقييمات جوجل الموثّقة' : 'Verified Google Rating'}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="font-editorial text-2xl font-semibold text-[#1F171A]">
              {isAr ? 'آراء موثّقة من ضيفات المدينة المنورة' : 'Verified Reflections from Madinah Guests'}
            </h3>
            <p className="text-xs text-[#5F4E54] tabular-nums">
              {isAr
                ? `${formatNumber(stats.googleCount, 'ar')} تقييم جوجل موثّق · ${formatNumber(stats.withPhotosCount, 'ar')} تحوّلات قبل وبعد · ${formatNumber(stats.total, 'ar')} إجمالي التقييمات المعروضة`
                : `${stats.googleCount} Verified Google Reviews · ${stats.withPhotosCount} Before & After Showcases · ${stats.total} Featured Reviews`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow hover:bg-[#D5AE69] transition-all cursor-pointer whitespace-nowrap shrink-0 self-stretch sm:self-start lg:self-auto"
        >
          <PenLine className="w-4 h-4" />
          <span>{isAr ? 'أضيفي تقييمكِ وصوركِ' : 'Write a Review & Upload Photos'}</span>
        </button>
      </div>

      {/* Interactive Filter & Sort Bar */}
      <div className="bg-[#FAF7F4] border border-[#E4D5CD] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          {/* Primary Verification & Media Filter Tabs */}
          <div
            role="tablist"
            aria-label={isAr ? 'تصفية التقييمات حسب المصدر' : 'Filter reviews by verification'}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap"
          >
            {(
              [
                {
                  id: 'all',
                  label: isAr
                    ? `الكل (${formatNumber(stats.total, 'ar')})`
                    : `All Reviews (${stats.total})`,
                },
                {
                  id: 'google',
                  label: isAr
                    ? `تقييمات جوجل الموثّقة (${formatNumber(stats.googleCount, 'ar')})`
                    : `Verified Google (${stats.googleCount})`,
                },
                {
                  id: 'with_photos',
                  label: isAr
                    ? `بصور قبل وبعد (${formatNumber(stats.withPhotosCount, 'ar')})`
                    : `With Before & After (${stats.withPhotosCount})`,
                },
              ] as Array<{ id: VerificationFilter; label: string }>
            ).map((tab) => {
              const active = verificationFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setVerificationFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#1F171A] text-[#FAF7F4]'
                      : 'bg-[#EFE2DC]/70 text-[#5F4E54] hover:text-[#1F171A] hover:bg-[#EFE2DC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Star Rating Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            {(
              [
                { id: 'all', label: isAr ? 'كل النجوم' : 'All Stars' },
                { id: 5, label: isAr ? '٥ ★' : '5 ★' },
                { id: 4, label: isAr ? '٤ ★' : '4 ★' },
                { id: 3, label: isAr ? '٣ ★ فأقل' : '3 ★ & under' },
              ] as Array<{ id: StarFilter; label: string }>
            ).map((opt) => {
              const active = starFilter === opt.id;
              return (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => setStarFilter(opt.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#F6ECE7] border-[#C69C53] text-[#1F171A]'
                      : 'bg-white border-[#E4D5CD] text-[#5F4E54] hover:border-[#C69C53]/70 hover:text-[#1F171A]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Category & Sort Controls */}
        <div className="pt-3 border-t border-[#EFE2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F4E54]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8E6B28]" />
              <span>{isAr ? 'الخدمة:' : 'Ritual:'}</span>
            </span>
            <select
              aria-label={isAr ? 'تصفية حسب الخدمة' : 'Filter by service category'}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as ServiceCategory | 'all')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg bg-white border border-[#E4D5CD] text-xs font-medium text-[#1F171A] focus:border-[#C69C53] outline-none"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat][lang]}
                </option>
              ))}
            </select>

            <select
              aria-label={isAr ? 'ترتيب التقييمات' : 'Sort reviews'}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg bg-white border border-[#E4D5CD] text-xs font-medium text-[#1F171A] focus:border-[#C69C53] outline-none"
            >
              <option value="newest">{isAr ? 'الأحدث أولاً' : 'Most Recent'}</option>
              <option value="highest">{isAr ? 'الأعلى تقييماً' : 'Highest Rated'}</option>
              <option value="with_photos">
                {isAr ? 'بصور قبل وبعد أولاً' : 'Photos First'}
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-[#5F4E54] tabular-nums">
            <span>
              {isAr
                ? `عرض ${formatNumber(filteredReviews.length, 'ar')} من ${formatNumber(reviews.length, 'ar')} تقييم`
                : `Showing ${filteredReviews.length} of ${reviews.length} reviews`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 min-h-[36px] px-2 text-[#8E6B28] hover:text-[#1F171A] font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filtered Reviews Grid */}
      {filteredReviews.length === 0 ? (
        <div className="bg-[#FAF7F4] border border-[#C69C53]/35 rounded-2xl p-10 text-center space-y-4">
          <p className="font-editorial text-2xl font-semibold text-[#1F171A]">
            {isAr ? 'لا توجد تقييمات مطابقة لهذا الفلتر حالياً' : 'No reviews match these filters yet'}
          </p>
          <p className="text-xs text-[#5F4E54]">
            {isAr
              ? 'جرّبي توسيع خيارات التصفية أو كوني أول من يشارك تجربته في هذا القسم.'
              : 'Try clearing a filter or be the first guest to share a testimonial for this ritual.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-lg border border-[#1F171A]/20 text-[#1F171A] text-xs font-semibold hover:bg-[#EFE2DC] transition-colors cursor-pointer"
            >
              {isAr ? 'عرض جميع التقييمات' : 'Show All Reviews'}
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-5 py-2.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] transition-colors cursor-pointer"
            >
              {isAr ? 'أضيفي تقييمكِ' : 'Share Your Testimonial'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredReviews.map((review, idx) => (
            <motion.blockquote
              key={`${verificationFilter}-${starFilter}-${categoryFilter}-${review.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.42,
                delay: Math.min(idx * 0.045, 0.22),
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group relative bg-[#FAF7F4] border border-[#C69C53]/30 hover:border-[#C69C53] rounded-2xl p-6 flex flex-col justify-between gap-5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_20px_42px_-22px_rgba(31,23,26,0.2)]"
            >
              {/* Subtle Top Gold Hairline on Hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-10 h-px bg-gradient-to-r from-transparent via-[#C69C53] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              />

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-[#C69C53]">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-3.5 h-3.5 ${
                          starIdx < review.rating
                            ? 'fill-[#C69C53] text-[#C69C53]'
                            : 'fill-transparent text-[#C69C53]/35'
                        }`}
                      />
                    ))}
                  </div>
                  {renderSourceCredential(review)}
                </div>

                <p className="text-sm text-[#1F171A] leading-relaxed">
                  &ldquo;{review.quote[lang]}&rdquo;
                </p>

                <BeforeAfterShowcase
                  review={review}
                  lang={lang}
                  onExpand={() => setLightboxReview(review)}
                />
              </div>

              <footer className="pt-3.5 border-t border-[#EFE2DC] flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1F171A] truncate">
                    {review.author[lang]}
                  </p>
                  <p className="text-xs text-[#5F4E54] mt-0.5">
                    {review.serviceTag[lang]}
                  </p>
                </div>
                <span className="text-[11px] text-[#5F4E54] whitespace-nowrap shrink-0">
                  {review.dateLabel[lang]}
                </span>
              </footer>
            </motion.blockquote>
          ))}
        </div>
      )}

      {/* Testimonial Submission Modal */}
      <TestimonialModal
        open={modalOpen}
        lang={lang}
        services={services}
        onClose={() => setModalOpen(false)}
        onSubmitted={() => {
          onReviewAdded();
        }}
      />

      {/* Full-View Before/After Transformation Lightbox */}
      {lightboxReview && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F171A]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxReview(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#FAF7F4] border-t sm:border border-[#C69C53]/50 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 sm:px-6 bg-[#1F171A] text-[#FAF7F4] flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <p className="text-xs text-[#C69C53] font-medium truncate">
                  {lightboxReview.serviceTag[lang]}
                </p>
                <h4 className="font-editorial text-2xl font-semibold truncate">
                  {lightboxReview.author[lang]}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setLightboxReview(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="min-w-[44px] min-h-[44px] -me-1 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 pb-safe sm:pb-6 space-y-5 overflow-y-auto">
              <div
                className={`grid gap-4 ${
                  lightboxReview.beforePhotoUrl && lightboxReview.afterPhotoUrl
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 max-w-xl mx-auto'
                }`}
              >
                {lightboxReview.beforePhotoUrl && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#5F4E54]">
                      {isAr ? 'قبل الجلسة' : 'Before Ritual'}
                    </p>
                    <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E4D5CD] bg-[#EFE2DC]">
                      <SafeImage
                        src={lightboxReview.beforePhotoUrl}
                        alt={isAr ? 'قبل الجلسة' : 'Before photo'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {lightboxReview.afterPhotoUrl && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#8E6B28]">
                      {isAr ? 'بعد الجلسة' : 'After Ritual'}
                    </p>
                    <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#C69C53]/60 bg-[#EFE2DC]">
                      <SafeImage
                        src={lightboxReview.afterPhotoUrl}
                        alt={isAr ? 'بعد الجلسة' : 'After photo'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              <p className="text-sm text-[#1F171A] leading-relaxed border-t border-[#E4D5CD] pt-4">
                &ldquo;{lightboxReview.quote[lang]}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
