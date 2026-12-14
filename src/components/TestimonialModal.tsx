import { useRef, useState } from 'react';
import { Camera, Check, ShieldCheck, Star, Trash2, Upload, X } from 'lucide-react';
import type { Language, ReviewItem, SalonService, ServiceCategory } from '../types';
import { CATEGORY_LABELS, formatNumber } from '../i18n';
import { apiFetch } from '../lib/apiClient';

interface TestimonialModalProps {
  open: boolean;
  lang: Language;
  services: SalonService[];
  onClose: () => void;
  onSubmitted: (review: ReviewItem) => void;
}

const SERVICE_CATEGORIES: ServiceCategory[] = [
  'bridal_makeup',
  'hair',
  'hammam_spa',
  'nails',
  'skincare',
  'home_service',
];

const RATING_LABELS: Record<number, { en: string; ar: string }> = {
  1: { en: 'Needs Improvement', ar: 'بحاجة لتحسين' },
  2: { en: 'Fair Experience', ar: 'تجربة مقبولة' },
  3: { en: 'Pleasant Visit', ar: 'زيارة جيدة' },
  4: { en: 'Wonderful Experience', ar: 'تجربة رائعة جداً' },
  5: { en: 'Extraordinary Sanctuary Experience', ar: 'تجربة فاخرة واستثنائية' },
};

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('READ_ERROR'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('READ_ERROR'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('IMAGE_ERROR'));
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width <= maxSide && height <= maxSide && file.size <= 1.6 * 1024 * 1024) {
          resolve(rawDataUrl);
          return;
        }
        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, 0.86));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function TestimonialModal({
  open,
  lang,
  services,
  onClose,
  onSubmitted,
}: TestimonialModalProps) {
  const isAr = lang === 'ar';

  const [authorName, setAuthorName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('hair');
  const [serviceId, setServiceId] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [quote, setQuote] = useState('');

  const [beforePhoto, setBeforePhoto] = useState<string | null>(null);
  const [afterPhoto, setAfterPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdReview, setCreatedReview] = useState<ReviewItem | null>(null);

  const beforeInputRef = useRef<HTMLInputElement | null>(null);
  const afterInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const categoryServices = services.filter((s) => s.category === category);
  const activeStars = hoverRating || rating;

  function resetForm() {
    setAuthorName('');
    setCategory('hair');
    setServiceId('');
    setBookingCode('');
    setRating(5);
    setHoverRating(0);
    setQuote('');
    setBeforePhoto(null);
    setAfterPhoto(null);
    setPhotoError('');
    setError('');
    setCreatedReview(null);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  async function handleFileSelect(file: File | undefined, slot: 'before' | 'after') {
    if (!file) return;
    setPhotoError('');

    if (!ALLOWED_MIME.has(file.type)) {
      setPhotoError(
        isAr
          ? 'يرجى اختيار صورة بصيغة متوافقة فقط.'
          : 'Please upload a JPEG, PNG, or WebP photograph.'
      );
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setPhotoError(
        isAr
          ? 'حجم الصورة كبير جداً، يرجى اختيار صورة أصغر.'
          : 'Image file is too large. Please select a photo under 8 MB.'
      );
      return;
    }

    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (slot === 'before') {
        setBeforePhoto(dataUrl);
      } else {
        setAfterPhoto(dataUrl);
      }
    } catch {
      setPhotoError(
        isAr
          ? 'تعذر قراءة الصورة المختارة، يرجى المحاولة بصورة أخرى.'
          : 'Could not process the selected photo. Please try another image.'
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (authorName.trim().length < 2) {
      setError(isAr ? 'يرجى إدخال اسمكِ الكريم.' : 'Please enter your name.');
      return;
    }
    if (quote.trim().length < 10) {
      setError(
        isAr
          ? 'يرجى كتابة تجربتكِ بما لا يقل عن عشرة أحرف.'
          : 'Please write at least 10 characters sharing your experience.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          category,
          serviceId: serviceId || undefined,
          bookingCode: bookingCode.trim() || undefined,
          rating,
          quote: quote.trim(),
          language: lang,
          beforePhotoDataUrl: beforePhoto || undefined,
          afterPhotoDataUrl: afterPhoto || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            (isAr ? 'تعذر نشر تقييمكِ حالياً، حاولي مرة أخرى.' : 'Unable to publish your testimonial right now.')
        );
      } else if (data.review) {
        setCreatedReview(data.review as ReviewItem);
        onSubmitted(data.review as ReviewItem);
      }
    } catch {
      setError(
        isAr ? 'حدث خطأ في الاتصال، يرجى المحاولة مجدداً.' : 'Network error. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F171A]/70 backdrop-blur-[2px] p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimonial-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#FAF7F4] border-t sm:border border-[#C69C53]/50 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col">
        {/* Obsidian Editorial Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 bg-[#1F171A] text-[#FAF7F4] flex items-center justify-between gap-4 shrink-0 border-b border-[#C69C53]/30">
          <div>
            <p className="text-xs font-medium text-[#C69C53]">
              {isAr ? 'تجارب ضيفات ملاذ ليان' : 'Layan Guest Reflections'}
            </p>
            <h3 id="testimonial-modal-title" className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
              {isAr ? 'شاركي تجربتكِ وتقييمكِ' : 'Share Your Sanctuary Testimonial'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={isAr ? 'إغلاق النافذة' : 'Close dialog'}
            className="min-w-[44px] min-h-[44px] -me-1 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 pb-safe sm:pb-6">
          {createdReview ? (
            <div className="py-6 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-[#EFE2DC] border border-[#C69C53] mx-auto flex items-center justify-center text-[#8E6B28]">
                <Check className="w-6 h-6" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h4 className="font-editorial text-3xl font-semibold text-[#1F171A]">
                  {isAr ? 'شكراً لمشاركتكِ الراقية' : 'Thank You for Your Reflection'}
                </h4>
                <p className="text-sm text-[#5F4E54] leading-relaxed">
                  {createdReview.source === 'verified_visit'
                    ? isAr
                      ? 'تم التحقق من رقم حجزكِ ونشر تقييمكِ بشارة الزيارة الموثّقة فوراً في سجل تجارب الضيفات.'
                      : 'Your booking reference was verified and your testimonial is now live with a Verified Sanctuary Visit credential.'
                    : isAr
                      ? 'تم نشر تقييمكِ بنجاح في سجل تجارب ضيفات صالون ليان بالمدينة المنورة.'
                      : 'Your testimonial has been published live to our Madinah guest gallery.'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 text-[#C69C53]">
                {Array.from({ length: createdReview.rating }).map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 fill-[#C69C53]" />
                ))}
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-7 py-3 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-sm font-semibold hover:bg-[#31252A] transition-colors cursor-pointer"
                >
                  {isAr ? 'عرض التقييمات الآن' : 'View Published Reviews'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Interactive Star Rating Selector */}
              <div className="rounded-xl bg-[#EFE2DC]/65 border border-[#C69C53]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1F171A]">
                    {isAr ? 'تقييمكِ العام للتجربة' : 'Your Overall Rating'}
                  </p>
                  <p className="text-xs text-[#8E6B28] font-medium mt-0.5">
                    {RATING_LABELS[activeStars]?.[lang]}
                  </p>
                </div>

                <div
                  className="flex items-center gap-1.5"
                  role="radiogroup"
                  aria-label={isAr ? 'اختاري عدد النجوم' : 'Select star rating'}
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const filled = starValue <= activeStars;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={rating === starValue}
                        aria-label={
                          isAr
                            ? `${formatNumber(starValue, 'ar')} من ٥ نجوم`
                            : `${starValue} out of 5 stars`
                        }
                        onMouseEnter={() => setHoverRating(starValue)}
                        onClick={() => setRating(starValue)}
                        className="p-1 rounded-md transition-transform duration-200 hover:scale-110 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C69C53]"
                      >
                        <Star
                          className={`w-7 h-7 transition-colors ${
                            filled
                              ? 'fill-[#C69C53] text-[#C69C53]'
                              : 'fill-transparent text-[#C69C53]/45'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="review-author" className="block text-xs font-semibold text-[#1F171A] mb-1.5">
                    {isAr ? 'الاسم الكريم' : 'Your Name'} *
                  </label>
                  <input
                    id="review-author"
                    type="text"
                    required
                    maxLength={80}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={isAr ? 'مثال: ريم العتيبي' : 'e.g. Reem Al-Otaibi'}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5CD] text-sm text-[#1F171A] placeholder:text-[#5F4E54]/60 focus:border-[#C69C53] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="review-booking-code" className="block text-xs font-semibold text-[#1F171A] mb-1.5">
                    {isAr ? 'رقم الحجز للتحقق (اختياري)' : 'Booking Code to Verify (Optional)'}
                  </label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-[#8E6B28] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      id="review-booking-code"
                      type="text"
                      maxLength={20}
                      value={bookingCode}
                      onChange={(e) => setBookingCode(e.target.value)}
                      placeholder={isAr ? 'أدخلي رقم حجزكِ لتوثيق الزيارة' : 'e.g. LYN-2401'}
                      className="w-full ps-9 pe-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5CD] text-sm text-[#1F171A] placeholder:text-[#5F4E54]/60 focus:border-[#C69C53] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Service Category & Ritual Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="review-category" className="block text-xs font-semibold text-[#1F171A] mb-1.5">
                    {isAr ? 'قسم الخدمة' : 'Ritual Category'} *
                  </label>
                  <select
                    id="review-category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value as ServiceCategory);
                      setServiceId('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5CD] text-sm text-[#1F171A] focus:border-[#C69C53] outline-none"
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="review-service" className="block text-xs font-semibold text-[#1F171A] mb-1.5">
                    {isAr ? 'الخدمة المحددة (اختياري)' : 'Specific Service (Optional)'}
                  </label>
                  <select
                    id="review-service"
                    value={serviceId}
                    onChange={(e) => setServiceId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5CD] text-sm text-[#1F171A] focus:border-[#C69C53] outline-none"
                  >
                    <option value="">
                      {isAr ? 'اختاري الخدمة...' : 'Select a specific ritual...'}
                    </option>
                    {categoryServices.map((srv) => (
                      <option key={srv.id} value={srv.id}>
                        {srv.name[lang]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Written Testimonial */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="review-quote" className="text-xs font-semibold text-[#1F171A]">
                    {isAr ? 'تفاصيل تجربتكِ معنا' : 'Your Testimonial'} *
                  </label>
                  <span className="text-[11px] text-[#5F4E54] tabular-nums">
                    {formatNumber(quote.length, lang)} / {formatNumber(600, lang)}
                  </span>
                </div>
                <textarea
                  id="review-quote"
                  required
                  rows={3}
                  maxLength={600}
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder={
                    isAr
                      ? 'صفي لنا الأجواء، الخصوصية، اهتمام الخبيرة، ونتيجة الجلسة...'
                      : 'Tell fellow guests about the privacy, your artist’s care, and your finished look...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5CD] text-sm text-[#1F171A] placeholder:text-[#5F4E54]/60 focus:border-[#C69C53] outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Optional Before & After Photo Uploads */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1F171A] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#8E6B28]" />
                    <span>
                      {isAr
                        ? 'صور التحوّل قبل وبعد الجلسة (اختياري)'
                        : 'Before & After Transformation Photos (Optional)'}
                    </span>
                  </p>
                  <span className="text-[11px] text-[#5F4E54]">
                    {isAr ? 'مناسبة للشعر أو الأظافر' : 'Ideal for hair or nail artistry'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Before Photo Upload Slot */}
                  <div className="rounded-xl border border-dashed border-[#C69C53]/55 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1F171A]">
                        {isAr ? 'صورة قبل الجلسة' : 'Before Photo'}
                      </span>
                      {beforePhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setBeforePhoto(null);
                            if (beforeInputRef.current) beforeInputRef.current.value = '';
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#8E6B28] hover:text-[#1F171A] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{isAr ? 'إزالة' : 'Remove'}</span>
                        </button>
                      )}
                    </div>

                    {beforePhoto ? (
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#EFE2DC] border border-[#E4D5CD]">
                        <img
                          src={beforePhoto}
                          alt={isAr ? 'معاينة صورة قبل الجلسة' : 'Before photo preview'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => beforeInputRef.current?.click()}
                        className="w-full aspect-[4/3] rounded-lg bg-[#FAF7F4] hover:bg-[#EFE2DC]/70 border border-[#E4D5CD] flex flex-col items-center justify-center gap-2 text-[#5F4E54] hover:text-[#1F171A] transition-colors cursor-pointer"
                      >
                        <Upload className="w-5 h-5 text-[#8E6B28]" />
                        <span className="text-xs font-medium">
                          {isAr ? 'اختاري صورة قبل' : 'Upload Before Photo'}
                        </span>
                      </button>
                    )}
                    <input
                      ref={beforeInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleFileSelect(e.target.files?.[0], 'before')}
                    />
                  </div>

                  {/* After Photo Upload Slot */}
                  <div className="rounded-xl border border-dashed border-[#C69C53]/55 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1F171A]">
                        {isAr ? 'صورة بعد الجلسة' : 'After Photo'}
                      </span>
                      {afterPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setAfterPhoto(null);
                            if (afterInputRef.current) afterInputRef.current.value = '';
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#8E6B28] hover:text-[#1F171A] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{isAr ? 'إزالة' : 'Remove'}</span>
                        </button>
                      )}
                    </div>

                    {afterPhoto ? (
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#EFE2DC] border border-[#E4D5CD]">
                        <img
                          src={afterPhoto}
                          alt={isAr ? 'معاينة صورة بعد الجلسة' : 'After photo preview'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => afterInputRef.current?.click()}
                        className="w-full aspect-[4/3] rounded-lg bg-[#FAF7F4] hover:bg-[#EFE2DC]/70 border border-[#E4D5CD] flex flex-col items-center justify-center gap-2 text-[#5F4E54] hover:text-[#1F171A] transition-colors cursor-pointer"
                      >
                        <Upload className="w-5 h-5 text-[#8E6B28]" />
                        <span className="text-xs font-medium">
                          {isAr ? 'اختاري صورة بعد' : 'Upload After Photo'}
                        </span>
                      </button>
                    )}
                    <input
                      ref={afterInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleFileSelect(e.target.files?.[0], 'after')}
                    />
                  </div>
                </div>

                {photoError && <p className="text-xs text-[#8E2A38] font-medium">{photoError}</p>}
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-[#EFE2DC] border border-[#C69C53]/50 text-xs text-[#1F171A] font-medium">
                  {error}
                </div>
              )}

              {/* Submit Actions */}
              <div className="pt-3 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 border-t border-[#E4D5CD]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[48px] px-5 py-3 rounded-xl border border-[#1F171A]/20 text-[#1F171A] text-xs font-semibold hover:bg-[#EFE2DC] transition-colors cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[48px] px-7 py-3 rounded-xl bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow hover:bg-[#D5AE69] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? isAr
                      ? 'جاري نشر التقييم...'
                      : 'Publishing Testimonial...'
                    : isAr
                      ? 'نشر التقييم الآن'
                      : 'Publish Testimonial'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
