import { ArrowLeft, ArrowRight, Clock, ShoppingBag, Trash2, X } from 'lucide-react';
import type { HomeCareProduct, Language, SalonService } from '../types';
import { formatDuration, formatNumber, formatSar } from '../i18n';
import { SafeImage } from './SafeImage';

interface BeautyBagDrawerProps {
  open: boolean;
  lang: Language;
  services: SalonService[];
  products: Array<{ product: HomeCareProduct; qty: number }>;
  onClose: () => void;
  onRemoveService: (serviceId: string) => void;
  onAddProduct: (productId: string) => void;
  onRemoveProduct: (productId: string) => void;
  onProceedToBooking: () => void;
}

export function BeautyBagDrawer({
  open,
  lang,
  services,
  products,
  onClose,
  onRemoveService,
  onAddProduct,
  onRemoveProduct,
  onProceedToBooking,
}: BeautyBagDrawerProps) {
  if (!open) return null;

  const isAr = lang === 'ar';
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  const totalItems =
    services.length + products.reduce((sum, entry) => sum + entry.qty, 0);
  const totalMins = services.reduce((sum, s) => sum + s.durationMins, 0);
  const totalSar =
    services.reduce((sum, s) => sum + s.priceSar, 0) +
    products.reduce((sum, entry) => sum + entry.product.priceSar * entry.qty, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F171A]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'حقيبة جمالكِ' : 'Your Beauty Bag'}
    >
      {/* Click outside backdrop */}
      <button
        type="button"
        aria-label={isAr ? 'إغلاق الحقيبة' : 'Close drawer'}
        onClick={onClose}
        className="flex-1 cursor-default"
      />

      <aside className="w-full max-w-md bg-[#FAF7F4] border-s border-[#E4D5CD] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 bg-[#1F171A] text-[#FAF7F4] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-[#C69C53]" />
            <div>
              <h2 className="font-editorial text-2xl font-semibold leading-none">
                {isAr ? 'حقيبة جمالكِ' : 'Your Beauty Bag'}
              </h2>
              <p className="text-[11px] text-[#EFE2DC]/80 mt-1 tabular-nums">
                {formatNumber(totalItems, lang)}{' '}
                {isAr
                  ? totalItems === 1
                    ? 'عنصر مختار'
                    : 'عناصر مختارة'
                  : totalItems === 1
                    ? 'ritual selected'
                    : 'rituals selected'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="min-w-[44px] min-h-[44px] -me-2 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Itemized List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {totalItems === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-8 h-8 text-[#C69C53] mx-auto" strokeWidth={1.4} />
              <p className="font-editorial text-2xl font-semibold text-[#1F171A]">
                {isAr ? 'حقيبتكِ فارغة حالياً' : 'Your Beauty Bag is Empty'}
              </p>
              <p className="text-xs text-[#5F4E54] max-w-xs mx-auto leading-relaxed">
                {isAr
                  ? 'أضيفي خدمات الشعر أو الأظافر أو الحمام المغربي لجمعها في زيارة واحدة فاخرة.'
                  : 'Select hair, bridal, nail, or Hammam rituals from our menu to combine everything into one sanctuary visit.'}
              </p>
            </div>
          ) : (
            <>
              {services.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#8E6B28]">
                    {isAr ? 'الخدمات المختارة' : 'Selected Sanctuary Rituals'}
                  </p>
                  <div className="divide-y divide-[#E4D5CD] border-y border-[#E4D5CD]">
                    {services.map((srv) => (
                      <div key={srv.id} className="py-3.5 flex items-center gap-3.5">
                        <div className="w-14 h-16 rounded-t-full rounded-b-md overflow-hidden bg-[#EFE2DC] shrink-0 border border-[#C69C53]/30">
                          <SafeImage
                            src={srv.imageUrl}
                            alt={srv.name[lang]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#1F171A] truncate">
                            {srv.name[lang]}
                          </p>
                          <p className="text-xs text-[#5F4E54] mt-0.5 tabular-nums">
                            {formatDuration(srv.durationMins, lang)} · {formatSar(srv.priceSar, lang)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveService(srv.id)}
                          aria-label={isAr ? 'حذف الخدمة' : 'Remove service'}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#5F4E54] hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {products.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#8E6B28]">
                    {isAr ? 'منتجات العناية المنزلية' : 'Home-Care Boutique Additions'}
                  </p>
                  <div className="divide-y divide-[#E4D5CD] border-y border-[#E4D5CD]">
                    {products.map(({ product, qty }) => (
                      <div key={product.id} className="py-3.5 flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#EFE2DC] shrink-0">
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name[lang]}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#1F171A] truncate">
                            {product.name[lang]}
                          </p>
                          <p className="text-xs text-[#5F4E54] mt-0.5 tabular-nums">
                            {formatSar(product.priceSar * qty, lang)}
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-[#EFE2DC] rounded-lg p-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRemoveProduct(product.id)}
                            className="w-8 h-8 rounded-md text-sm font-bold text-[#1F171A] flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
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
                            className="w-8 h-8 rounded-md text-sm font-bold text-[#1F171A] flex items-center justify-center hover:bg-[#E4D5CD] cursor-pointer"
                            aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {totalItems > 0 && (
          <div className="p-5 sm:p-6 pb-safe sm:pb-6 bg-[#EFE2DC] border-t border-[#E4D5CD] space-y-4">
            <div className="space-y-1.5 text-xs text-[#5F4E54]">
              {totalMins > 0 && (
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#8E6B28]" />
                    {isAr ? 'إجمالي مدة الجلسة' : 'Total Session Time'}
                  </span>
                  <span className="font-semibold text-[#1F171A] tabular-nums">
                    {formatDuration(totalMins, lang)}
                  </span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-2 border-t border-[#D8C5BC]">
                <span className="text-sm font-semibold text-[#1F171A]">
                  {isAr ? 'الإجمالي التقديري' : 'Estimated Total'}
                </span>
                <span className="font-editorial text-2xl font-bold text-[#1F171A] tabular-nums">
                  {formatSar(totalSar, lang)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToBooking();
              }}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D4AD67] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>{isAr ? 'المتابعة لاختيار الموعد والخبيرة' : 'Continue to Date & Specialist'}</span>
              <ForwardArrow className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
