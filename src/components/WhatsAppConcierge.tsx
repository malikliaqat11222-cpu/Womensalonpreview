import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, ShieldCheck, X } from 'lucide-react';
import type { HomeCareProduct, Language, SalonService } from '../types';
import { formatNumber, formatSar } from '../i18n';

interface WhatsAppConciergeProps {
  lang: Language;
  phoneDigits: string;
  selectedServices: SalonService[];
  selectedProducts: Array<{ product: HomeCareProduct; qty: number }>;
  liftForBagBar?: boolean;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/[^\d]/g, '') || '966550004810';
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function WhatsAppConcierge({
  lang,
  phoneDigits,
  selectedServices,
  selectedProducts,
  liftForBagBar = false,
}: WhatsAppConciergeProps) {
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const bagCount =
    selectedServices.length + selectedProducts.reduce((sum, item) => sum + item.qty, 0);
  const bagTotalSar =
    selectedServices.reduce((sum, s) => sum + s.priceSar, 0) +
    selectedProducts.reduce((sum, item) => sum + item.product.priceSar * item.qty, 0);

  const bagSummaryMessage = useMemo(() => {
    if (bagCount === 0) return '';
    const lines: string[] = [];
    if (isAr) {
      lines.push('مرحباً صالون ليان للتجميل بالمدينة المنورة،');
      lines.push('أرغب في الاستفسار وحجز الخدمات التالية من حقيبة جمالي:');
      selectedServices.forEach((s) => {
        lines.push(`• ${s.name.ar} (${formatSar(s.priceSar, 'ar')})`);
      });
      selectedProducts.forEach(({ product, qty }) => {
        lines.push(
          `• ${product.name.ar} ×${formatNumber(qty, 'ar')} (${formatSar(product.priceSar * qty, 'ar')})`
        );
      });
      lines.push(`الإجمالي التقديري: ${formatSar(bagTotalSar, 'ar')}`);
    } else {
      lines.push('Hello Layan Beauty Lounge Madinah,');
      lines.push('I would like to inquire and book the following rituals from my Beauty Bag:');
      selectedServices.forEach((s) => {
        lines.push(`• ${s.name.en} (${formatSar(s.priceSar, 'en')})`);
      });
      selectedProducts.forEach(({ product, qty }) => {
        lines.push(`• ${product.name.en} ×${qty} (${formatSar(product.priceSar * qty, 'en')})`);
      });
      lines.push(`Estimated Total: ${formatSar(bagTotalSar, 'en')}`);
    }
    return lines.join('\n');
  }, [bagCount, bagTotalSar, isAr, selectedProducts, selectedServices]);

  const templates = useMemo(() => {
    const fourthTemplate =
      bagCount > 0
        ? {
            id: 'bag',
            label: isAr
              ? `إرسال حقيبة جمالي (${formatNumber(bagCount, 'ar')} · ${formatSar(bagTotalSar, 'ar')})`
              : `Share My Beauty Bag (${bagCount} · ${formatSar(bagTotalSar, 'en')})`,
            text: bagSummaryMessage,
          }
        : {
            id: 'keratin',
            label: isAr
              ? 'استفسار عن الكيراتين والحمام المغربي'
              : 'Keratin & Moroccan Hammam Info',
            text: isAr
              ? 'مرحباً صالون ليان، أرغب في الاستفسار عن جلسات الكيراتين الحريري والحمام المغربي الأصيل والمواعيد المتاحة.'
              : 'Hello Layan Beauty Lounge, I would like details and available slots for Silk Keratin and Authentic Moroccan Hammam.',
          };

    return [
      {
        id: 'bridal',
        label: isAr ? 'استفسار عن باقة وجناح العروس' : 'Bridal Suite & Wedding Inquiry',
        text: isAr
          ? 'مرحباً صالون ليان للتجميل، أرغب في الاستفسار عن باقة العروس الملكية وتوفر الجناح الخاص في حي سلطانة.'
          : 'Hello Layan Beauty Lounge, I would like to inquire about the Bridal Royal Sanctuary Package and private bridal suite availability.',
      },
      {
        id: 'home',
        label: isAr ? 'طلب الخدمة المنزلية بالمدينة' : 'Madinah Private Home Service',
        text: isAr
          ? 'مرحباً صالون ليان، أرغب في حجز الخدمة المنزلية الخاصة داخل المدينة المنورة، ما هي المواعيد المتاحة؟'
          : 'Hello Layan Beauty Lounge, I would like to book your Private At-Home Beauty Service in Madinah. What time slots are available?',
      },
      {
        id: 'today',
        label: isAr ? 'المواعيد المتاحة اليوم' : "Today's Available Slots",
        text: isAr
          ? 'مرحباً صالون ليان، هل توجد مواعيد متاحة اليوم في فرع سلطانة؟'
          : 'Hello Layan Beauty Lounge, do you have available appointment slots today at Al-Sultana sanctuary?',
      },
      fourthTemplate,
    ];
  }, [bagCount, bagSummaryMessage, bagTotalSar, isAr]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('today');
  const [message, setMessage] = useState<string>(templates[2].text);

  useEffect(() => {
    const matched = templates.find((t) => t.id === selectedTemplateId) || templates[2];
    setMessage(matched.text);
  }, [lang, templates, selectedTemplateId]);

  const waHref = buildWhatsAppUrl(phoneDigits, message.trim() || templates[2].text);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div
      className={`fixed end-4 sm:end-6 z-40 flex flex-col items-end gap-3 transition-all duration-300 ${
        liftForBagBar ? 'bottom-24 sm:bottom-20' : 'bottom-4 sm:bottom-6'
      }`}
    >
      {/* Expanded Luxury Concierge Popover */}
      {open && (
        <div
          role="dialog"
          aria-label={isAr ? 'خدمة عميلات ليان عبر واتساب' : 'Layan WhatsApp Concierge'}
          className="w-[calc(100vw-2rem)] max-w-sm max-h-[75dvh] flex flex-col bg-[#FAF7F4] border border-[#C69C53]/55 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Obsidian Header */}
          <div className="bg-[#1F171A] text-[#FAF7F4] px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 border-b border-[#C69C53]/30 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-[#C69C53]/20 border border-[#C69C53]/60 flex items-center justify-center text-[#C69C53] shrink-0">
                <MessageCircle className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="font-editorial text-lg font-semibold leading-tight truncate">
                  {isAr ? 'استقبال ليان عبر واتساب' : 'Layan WhatsApp Concierge'}
                </p>
                <p className="text-[11px] text-[#EFE2DC]/80 flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3 h-3 text-[#C69C53] shrink-0" />
                  <span className="truncate">
                    {isAr ? 'رد نسائي خاص · حي سلطانة' : 'Private Female Reception · Madinah'}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isAr ? 'إغلاق نافذة واتساب' : 'Close WhatsApp concierge'}
              className="min-w-[40px] min-h-[40px] -me-1 flex items-center justify-center rounded-lg text-[#EFE2DC] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 overflow-y-auto">
            <p className="text-[11px] font-semibold text-[#8E6B28]">
              {isAr ? 'اختاري رسالة جاهزة بنقرة واحدة:' : 'Choose a one-tap quick message:'}
            </p>

            <div className="grid grid-cols-1 gap-1.5">
              {templates.map((tpl) => {
                const active = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId(tpl.id);
                      setMessage(tpl.text);
                    }}
                    className={`w-full min-h-[42px] text-start px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFE2DC] border-[#C69C53] text-[#1F171A]'
                        : 'bg-white border-[#E4D5CD] text-[#5F4E54] hover:border-[#C69C53]/70 hover:text-[#1F171A]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wa-concierge-msg" className="block text-[11px] font-medium text-[#5F4E54]">
                {isAr ? 'معاينة الرسالة (يمكنكِ تعديلها):' : 'Message preview (editable):'}
              </label>
              <textarea
                id="wa-concierge-msg"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5CD] text-xs text-[#1F171A] leading-relaxed resize-none focus:border-[#C69C53] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C69C53] text-[#1F171A] text-xs font-semibold gold-cta-glow hover:bg-[#D5AE69] active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'فتح في واتساب' : 'Open in WhatsApp'}</span>
                <ExternalLink className="w-3 h-3 opacity-80" />
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#1F171A]/20 bg-white text-[#1F171A] text-xs font-semibold hover:bg-[#EFE2DC] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#8E6B28]" />
                    <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#5F4E54]" />
                    <span>{isAr ? 'نسخ' : 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Concierge Trigger Button — Sleek circular emblem on mobile, labeled pill on tablet/desktop */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={isAr ? 'تواصل فوري عبر واتساب' : 'Open WhatsApp Concierge'}
        className="group inline-flex items-center justify-center sm:gap-2.5 w-13 h-13 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-[#1F171A] text-[#FAF7F4] border border-[#C69C53]/75 shadow-[0_14px_34px_-10px_rgba(31,23,26,0.55)] hover:bg-[#2E2227] hover:border-[#C69C53] active:scale-[0.96] transition-all duration-300 cursor-pointer"
      >
        <span className="w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-[#C69C53] text-[#1F171A] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
          {open ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
        </span>
        <span className="hidden sm:inline text-xs font-semibold tracking-tight whitespace-nowrap pe-1">
          {isAr ? 'واتساب ليان' : 'WhatsApp Concierge'}
        </span>
      </button>
    </div>
  );
}
