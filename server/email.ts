import { Resend } from 'resend';
import crypto from 'crypto';
import type {
  Booking,
  EmailNotificationPreview,
  EventRsvp,
  Language,
  LocalizedText,
} from '../src/types.ts';

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSlotForEmail(slotId: string, lang: Language): string {
  const map: Record<string, LocalizedText> = {
    '10:00': { en: '10:00 AM', ar: '١٠:٠٠ صباحاً' },
    '11:30': { en: '11:30 AM', ar: '١١:٣٠ صباحاً' },
    '13:00': { en: '1:00 PM', ar: '٠١:٠٠ ظهراً' },
    '14:30': { en: '2:30 PM', ar: '٠٢:٣٠ مساءً' },
    '16:00': { en: '4:00 PM', ar: '٠٤:٠٠ عصراً' },
    '17:30': { en: '5:30 PM', ar: '٠٥:٣٠ مساءً' },
    '19:00': { en: '7:00 PM', ar: '٠٧:٠٠ مساءً' },
    '20:30': { en: '8:30 PM', ar: '٠٨:٣٠ مساءً' },
  };
  return map[slotId]?.[lang] || slotId;
}

function getStatusCopy(booking: Booking): {
  subject: LocalizedText;
  headline: LocalizedText;
  body: LocalizedText;
} {
  const isHome = booking.location === 'home_service';
  const ref = booking.referenceCode;
  const districtEn = booking.madinahDistrictLocalized?.en || 'your Madinah residence';
  const districtAr = booking.madinahDistrictLocalized?.ar || 'منزلكِ بالمدينة المنورة';
  const slotEn = formatSlotForEmail(booking.timeSlotId, 'en');
  const slotAr = formatSlotForEmail(booking.timeSlotId, 'ar');

  switch (booking.status) {
    case 'confirmed':
      return {
        subject: {
          en: `Appointment Confirmed — Layan Beauty Lounge (${ref})`,
          ar: `تأكيد حجزكِ في صالون ليان للتجميل (${ref})`,
        },
        headline: {
          en: 'Your Sanctuary Appointment is Confirmed',
          ar: 'تم تأكيد موعدكِ بكل ترحيب',
        },
        body: {
          en: `We look forward to welcoming you on ${booking.date} at ${slotEn} with ${booking.specialistName.en}.`,
          ar: `يسعدنا استقبالكِ بتاريخ ${booking.date} الساعة ${slotAr} مع ${booking.specialistName.ar}.`,
        },
      };
    case 'preparing':
      return {
        subject: {
          en: `Preparing Your Session — Layan Beauty Lounge (${ref})`,
          ar: `جاري تجهيز جلستكِ — صالون ليان للتجميل (${ref})`,
        },
        headline: {
          en: 'Your Specialist is Preparing Your Ritual',
          ar: 'خبيرتكِ تستعد الآن لاستقبالكِ',
        },
        body: {
          en: `${booking.specialistName.en} is sanitizing tools and preparing your bespoke botanicals ahead of your session.`,
          ar: `تقوم ${booking.specialistName.ar} الآن بتعقيم الأدوات وتجهيز المستحضرات النباتية خصيصاً لجلستكِ.`,
        },
      };
    case 'ready_or_en_route':
      return isHome
        ? {
            subject: {
              en: `Your Beautician is En Route — Layan Beauty Lounge (${ref})`,
              ar: `خبيرة التجميل في طريقها إليكِ — صالون ليان (${ref})`,
            },
            headline: {
              en: 'Your Private Home-Service Artist is On the Way',
              ar: 'خبيرتكِ في الطريق إلى منزلكِ الآن',
            },
            body: {
              en: `${booking.specialistName.en} has departed our Madinah sanctuary and is heading to ${districtEn}.`,
              ar: `غادرت ${booking.specialistName.ar} الصالون متجهة إلى ${districtAr} بحقيبة التجميل الكاملة.`,
            },
          }
        : {
            subject: {
              en: `Your Private Suite is Ready — Layan Beauty Lounge (${ref})`,
              ar: `جناحكِ الخاص جاهز الآن — صالون ليان (${ref})`,
            },
            headline: {
              en: 'Your Private Suite is Ready for Arrival',
              ar: 'جناحكِ الخاص جاهز لاستقبالكِ',
            },
            body: {
              en: `Your women-only sanctuary suite in Al-Sultana is ready with ${booking.specialistName.en} and Saudi coffee hospitality.`,
              ar: `جناح العناية المغلق جاهز لكِ في فرع سلطانة مع ${booking.specialistName.ar} وضيافة القهوة السعودية.`,
            },
          };
    case 'completed':
      return {
        subject: {
          en: `Thank You for Visiting Layan Beauty Lounge (${ref})`,
          ar: `شكراً لزيارتكِ صالون ليان للتجميل (${ref})`,
        },
        headline: {
          en: 'Thank You for Spending Your Ritual With Us',
          ar: 'نتمنى أن تكون تجربتكِ قد نالت رضاكِ',
        },
        body: {
          en: 'We hope you feel radiant and restored. Share a quick review to enjoy ten percent off your next spa or skincare visit.',
          ar: 'نقدّر ثقتكِ الغالية ويسعدنا مشاركتكِ تقييم تجربتكِ للاستفادة من خصم عشرة بالمئة على زيارتكِ القادمة.',
        },
      };
    case 'rescheduled':
      return {
        subject: {
          en: `Appointment Rescheduled — Layan Beauty Lounge (${ref})`,
          ar: `تحديث موعد حجزكِ — صالون ليان للتجميل (${ref})`,
        },
        headline: {
          en: 'Your Appointment Schedule Was Updated',
          ar: 'تمت إعادة جدولة موعدكِ بنجاح',
        },
        body: {
          en: `Your reservation ${ref} has been moved to ${booking.date} at ${slotEn}.`,
          ar: `تم تحديث موعد حجزكِ رقم ${ref} إلى تاريخ ${booking.date} الساعة ${slotAr}.`,
        },
      };
  }
}

function buildLuxuryEmailHtml(params: {
  lang: Language;
  headline: string;
  clientName: string;
  bodyText: string;
  referenceCode?: string;
  rows: Array<{ label: string; value: string }>;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const dir = params.lang === 'ar' ? 'rtl' : 'ltr';
  const align = params.lang === 'ar' ? 'right' : 'left';
  const brandTitle =
    params.lang === 'ar' ? 'صالون ليان للتجميل — المدينة المنورة' : 'Layan Beauty Lounge — Madinah';
  const greeting =
    params.lang === 'ar'
      ? `أهلاً بكِ، ${escapeHtml(params.clientName)}`
      : `Warm greetings, ${escapeHtml(params.clientName)}`;
  const footerText =
    params.lang === 'ar'
      ? 'ملاذ نسائي خاص ١٠٠٪ · حي سلطانة، المدينة المنورة، المملكة العربية السعودية'
      : '100% Women-Only Private Sanctuary · Al-Sultana District, Madinah, Saudi Arabia';

  const safeRows = params.rows
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #EFE2DC;color:#5F4E54;font-size:13px;">${escapeHtml(r.label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #EFE2DC;color:#1F171A;font-size:13px;font-weight:600;text-align:${params.lang === 'ar' ? 'left' : 'right'};">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join('');

  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin-top:24px;text-align:center;">
          <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#C69C53;color:#1F171A;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:14px;font-weight:600;">${escapeHtml(params.ctaLabel)}</a>
        </div>`
      : '';

  return `<!doctype html>
<html lang="${params.lang}" dir="${dir}">
  <body style="margin:0;padding:24px;background-color:#FAF7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1F171A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E4D5CD;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background-color:#1F171A;padding:30px 32px;text-align:center;">
          <div style="color:#C69C53;font-size:12px;letter-spacing:1.5px;margin-bottom:8px;">${escapeHtml(brandTitle)}</div>
          <h1 style="margin:0;color:#FAF7F4;font-size:24px;font-weight:600;line-height:1.3;">${escapeHtml(params.headline)}</h1>
          ${params.referenceCode ? `<div style="margin-top:10px;color:#EFE2DC;font-size:13px;">${params.lang === 'ar' ? 'رقم المرجع' : 'Reference'}: ${escapeHtml(params.referenceCode)}</div>` : ''}
        </td>
      </tr>
      <tr>
        <td style="padding:32px;text-align:${align};">
          <p style="margin:0 0 12px;font-size:16px;font-weight:600;color:#1F171A;">${greeting}</p>
          <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#5F4E54;">${escapeHtml(params.bodyText)}</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #EFE2DC;">
            ${safeRows}
          </table>
          ${ctaBlock}
        </td>
      </tr>
      <tr>
        <td style="background-color:#EFE2DC;padding:18px 32px;text-align:center;font-size:12px;color:#5F4E54;">
          ${escapeHtml(footerText)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function dispatchViaResend(params: {
  to: string;
  subject: LocalizedText;
  html: string;
  trigger: EmailNotificationPreview['trigger'];
  summary: LocalizedText;
  language: Language;
  referenceCode?: string;
}): Promise<EmailNotificationPreview> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Layan Beauty Lounge <onboarding@resend.dev>';
  const nowIso = new Date().toISOString();
  const id = `eml-${crypto.randomBytes(4).toString('hex')}`;

  if (apiKey && apiKey.length > 5 && apiKey !== 'MY_RESEND_API_KEY') {
    try {
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from: fromEmail,
        to: [params.to],
        subject: params.subject[params.language],
        html: params.html,
      });

      if (!result.error) {
        return {
          id: result.data?.id || id,
          mode: 'live',
          to: params.to,
          subject: params.subject,
          trigger: params.trigger,
          summary: params.summary,
          language: params.language,
          referenceCode: params.referenceCode,
          sentAt: nowIso,
        };
      }
      console.warn('[Resend] Falling back to simulation preview:', result.error.message);
    } catch (err) {
      console.warn('[Resend] Fallback to simulation preview:', err instanceof Error ? err.message : String(err));
    }
  }

  return {
    id,
    mode: 'simulation',
    to: params.to,
    subject: params.subject,
    trigger: params.trigger,
    summary: params.summary,
    language: params.language,
    referenceCode: params.referenceCode,
    sentAt: nowIso,
  };
}

export async function sendBookingConfirmationEmail(booking: Booking): Promise<EmailNotificationPreview> {
  const lang = booking.language;
  const copy = getStatusCopy(booking);
  const serviceListEn = booking.items.map((i) => `${i.name.en}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(' · ');
  const serviceListAr = booking.items.map((i) => `${i.name.ar}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`).join(' · ');
  const slotEn = formatSlotForEmail(booking.timeSlotId, 'en');
  const slotAr = formatSlotForEmail(booking.timeSlotId, 'ar');

  const locationText =
    booking.location === 'home_service'
      ? lang === 'ar'
        ? `الخدمة المنزلية الخاصة (${booking.madinahDistrictLocalized?.ar || 'المدينة المنورة'})`
        : `Private Home Service (${booking.madinahDistrictLocalized?.en || 'Madinah'})`
      : lang === 'ar'
        ? 'زيارة الصالون — حي سلطانة، المدينة المنورة'
        : 'In-Salon Sanctuary — Al-Sultana, Madinah';

  const html = buildLuxuryEmailHtml({
    lang,
    headline: copy.headline[lang],
    clientName: booking.clientNameLocalized?.[lang] || booking.clientName,
    bodyText: copy.body[lang],
    referenceCode: booking.referenceCode,
    rows: [
      { label: lang === 'ar' ? 'الخدمات المختارة' : 'Selected Services', value: lang === 'ar' ? serviceListAr : serviceListEn },
      { label: lang === 'ar' ? 'الموقع' : 'Location', value: locationText },
      { label: lang === 'ar' ? 'الخبيرة' : 'Specialist', value: booking.specialistName[lang] },
      { label: lang === 'ar' ? 'التاريخ والوقت' : 'Date & Time', value: `${booking.date} · ${lang === 'ar' ? slotAr : slotEn}` },
      { label: lang === 'ar' ? 'الإجمالي' : 'Total Amount', value: `${booking.totalSar} ${lang === 'ar' ? 'ر.س' : 'SAR'}` },
    ],
  });

  return dispatchViaResend({
    to: booking.clientEmail,
    subject: copy.subject,
    html,
    trigger: 'booking_created',
    summary: {
      en: `${serviceListEn} · ${booking.date} ${slotEn} (${booking.totalSar} SAR)`,
      ar: `${serviceListAr} · ${booking.date} ${slotAr} (${booking.totalSar} ر.س)`,
    },
    language: lang,
    referenceCode: booking.referenceCode,
  });
}

export async function sendBookingStatusEmail(booking: Booking): Promise<EmailNotificationPreview> {
  const lang = booking.language;
  const copy = getStatusCopy(booking);
  const isCompleted = booking.status === 'completed';
  const slotLabel = formatSlotForEmail(booking.timeSlotId, lang);

  const html = buildLuxuryEmailHtml({
    lang,
    headline: copy.headline[lang],
    clientName: booking.clientNameLocalized?.[lang] || booking.clientName,
    bodyText: copy.body[lang],
    referenceCode: booking.referenceCode,
    rows: [
      { label: lang === 'ar' ? 'الخبيرة' : 'Specialist', value: booking.specialistName[lang] },
      { label: lang === 'ar' ? 'الموعد' : 'Scheduled Slot', value: `${booking.date} · ${slotLabel}` },
      { label: lang === 'ar' ? 'الإجمالي' : 'Total', value: `${booking.totalSar} ${lang === 'ar' ? 'ر.س' : 'SAR'}` },
    ],
    ctaLabel: isCompleted
      ? lang === 'ar'
        ? 'شاركي تقييمكِ الآن'
        : 'Share Your Review'
      : undefined,
    ctaUrl: isCompleted ? 'https://maps.google.com/?q=Madinah+Saudi+Arabia' : undefined,
  });

  return dispatchViaResend({
    to: booking.clientEmail,
    subject: copy.subject,
    html,
    trigger: 'status_updated',
    summary: copy.body,
    language: lang,
    referenceCode: booking.referenceCode,
  });
}

export async function sendEventRsvpEmail(rsvp: EventRsvp): Promise<EmailNotificationPreview> {
  const lang = rsvp.language;
  const subject: LocalizedText = {
    en: `Your Invitation Confirmed: ${rsvp.promotionTitle.en} — Layan Beauty Lounge`,
    ar: `تأكيد تسجيلكِ في: ${rsvp.promotionTitle.ar} — صالون ليان للتجميل`,
  };
  const headline =
    lang === 'ar' ? 'تم تأكيد تسجيلكِ بنجاح' : 'Your Private Salon Reservation is Confirmed';
  const bodyText =
    lang === 'ar'
      ? `يسعدنا حجز مقعدكِ في «${rsvp.promotionTitle.ar}». سيتواصل معكِ فريق الاستقبال النسائي قبل الموعد للتذكير.`
      : `We have reserved your place for "${rsvp.promotionTitle.en}". Our ladies-only concierge in Al-Sultana, Madinah will reach out ahead of time with arrival details.`;

  const html = buildLuxuryEmailHtml({
    lang,
    headline,
    clientName: rsvp.clientNameLocalized?.[lang] || rsvp.clientName,
    bodyText,
    rows: [
      { label: lang === 'ar' ? 'العرض أو الفعالية' : 'Event or Package', value: rsvp.promotionTitle[lang] },
      { label: lang === 'ar' ? 'عدد الضيفات' : 'Reserved Seats', value: String(rsvp.guests) },
      { label: lang === 'ar' ? 'رقم الجوال' : 'Mobile', value: rsvp.clientPhone },
    ],
  });

  return dispatchViaResend({
    to: rsvp.clientEmail,
    subject,
    html,
    trigger: 'event_rsvp',
    summary: {
      en: `${rsvp.promotionTitle.en} · ${rsvp.guests} seat(s)`,
      ar: `${rsvp.promotionTitle.ar} · ${rsvp.guests} مقعد`,
    },
    language: lang,
  });
}
