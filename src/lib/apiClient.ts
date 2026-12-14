import {
  createInitialStore,
  DEFAULT_SALON_WHATSAPP,
  getTodayIsoDate,
  HOME_SERVICE_FEE_SAR,
  IMAGES,
  STORE_SCHEMA_VERSION,
  type SalonStoreData,
} from '../../server/data.ts';
import type {
  AdminOverviewResponse,
  Booking,
  BookingItemSnapshot,
  BookingLocation,
  BookingStatus,
  ClientDirectoryEntry,
  EmailNotificationPreview,
  EventRsvp,
  Language,
  LocalizedText,
  PromotionEvent,
  PromotionType,
  PublicCatalogState,
  ReviewItem,
  SalonService,
  ServiceCategory,
} from '../types.ts';

const LOCAL_STORE_KEY = 'layan_beauty_salon_store_v3';
const API_TIMEOUT_MS = 4500;
const LOCAL_EVENT_NAME = 'layan-salon-local-event';

// Ephemeral in-memory offline session token (never persisted to localStorage)
let offlineAdminToken: string | null = null;

// Remember when backend is unreachable during the current page session so subsequent
// requests respond instantaneously without waiting for repeated network timeouts.
let preferOfflineStore = false;

const ALLOWED_CATEGORIES: ServiceCategory[] = [
  'hair',
  'bridal_makeup',
  'hammam_spa',
  'nails',
  'skincare',
  'home_service',
];

const ALLOWED_PROMO_TYPES: PromotionType[] = ['package', 'offer', 'event'];

const ALLOWED_STATUSES: BookingStatus[] = [
  'confirmed',
  'preparing',
  'ready_or_en_route',
  'completed',
  'rescheduled',
];

const ALLOWED_SLOTS = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00', '20:30'];

const MADINAH_DISTRICT_MAP: Record<string, LocalizedText> = {
  sultana: { en: 'Al-Sultana', ar: 'حي سلطانة' },
  aziziyah: { en: 'Al-Aziziyah', ar: 'حي العزيزية' },
  quba: { en: 'Quba', ar: 'حي قباء' },
  hijrah: { en: 'Al-Hijrah', ar: 'حي الهجرة' },
  king_fahd: { en: 'King Fahd District', ar: 'حي الملك فهد' },
  shuraybat: { en: 'Shuraybat', ar: 'حي شريبات' },
  ranuna: { en: 'Ranuna', ar: 'حي رانوناء' },
  khalidiyah: { en: 'Al-Khalidiyah', ar: 'حي الخالدية' },
};

const CATEGORY_FALLBACK_LABELS: Record<ServiceCategory, LocalizedText> = {
  bridal_makeup: { en: 'Bridal & Makeup', ar: 'العرائس والمكياج' },
  hair: { en: 'Hair & Color', ar: 'الشعر والصبغات' },
  hammam_spa: { en: 'Moroccan Hammam', ar: 'الحمام المغربي' },
  nails: { en: 'Nails & Pedicure', ar: 'الأظافر والبديكير' },
  skincare: { en: 'Facials & Skin', ar: 'العناية بالبشرة' },
  home_service: { en: 'Private At-Home Service', ar: 'الخدمة المنزلية الخاصة' },
};

function sanitizeText(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function isValidSafeDataImage(dataUrl: unknown): dataUrl is string {
  if (typeof dataUrl !== 'string') return false;
  const trimmed = dataUrl.trim();
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return false;
  }
  // Rough decoded byte size check (<= 2.5 MB)
  const commaIdx = trimmed.indexOf(',');
  const base64Len = trimmed.length - commaIdx - 1;
  return base64Len > 0 && base64Len * 0.75 <= 2.5 * 1024 * 1024;
}

function isValidImageUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) return true;
  if (isValidSafeDataImage(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function randomHex(bytes = 4): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

let inMemoryFallbackStore: SalonStoreData | null = null;

function loadLocalStore(): SalonStoreData {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SalonStoreData;
      if (
        parsed &&
        parsed.schemaVersion === STORE_SCHEMA_VERSION &&
        Array.isArray(parsed.services) &&
        Array.isArray(parsed.bookings)
      ) {
        inMemoryFallbackStore = parsed;
        return parsed;
      }
    }
  } catch {
    // localStorage blocked or corrupted; fall through to seed
  }

  if (inMemoryFallbackStore) {
    return inMemoryFallbackStore;
  }

  const seeded = createInitialStore();
  saveLocalStore(seeded);
  return seeded;
}

function saveLocalStore(store: SalonStoreData): void {
  inMemoryFallbackStore = store;
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota / private-mode restrictions; in-memory store still stays active
  }
}

function emitLocalEvent(detail: { type: string; referenceCode?: string; status?: string }): void {
  try {
    window.dispatchEvent(new CustomEvent(LOCAL_EVENT_NAME, { detail }));
  } catch {
    // ignore
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function buildPublicState(store: SalonStoreData): PublicCatalogState {
  return {
    services: store.services,
    products: store.products,
    specialists: store.specialists,
    promotions: store.promotions.filter((p) => p.active),
    reviews: store.reviews,
    lookbook: store.lookbook,
    salonWhatsApp: store.salonWhatsApp || DEFAULT_SALON_WHATSAPP,
    resendConfigured: false,
    adminPasscodeRequired: false,
  };
}

function buildAdminOverview(store: SalonStoreData): AdminOverviewResponse {
  const today = getTodayIsoDate();
  const todayBookings = store.bookings.filter((b) => b.date === today);
  const activeToday = todayBookings.length > 0 ? todayBookings : store.bookings;

  const todayExpectedRevenueSar = activeToday.reduce((sum, b) => sum + b.totalSar, 0);
  const inSalonCount = activeToday.filter((b) => b.location === 'in_salon').length;
  const homeServiceCount = activeToday.filter((b) => b.location === 'home_service').length;

  const serviceCounts = new Map<string, { count: number; name: LocalizedText }>();
  for (const booking of activeToday) {
    for (const item of booking.items) {
      if (item.kind !== 'service') continue;
      const existing = serviceCounts.get(item.id);
      if (existing) {
        existing.count += item.quantity;
      } else {
        serviceCounts.set(item.id, { count: item.quantity, name: item.name });
      }
    }
  }

  let mostBookedService: LocalizedText = {
    en: 'Authentic Moroccan Hammam & Black Soap Ritual',
    ar: 'الحمام المغربي الأصيل وطقوس الصابون البلدي',
  };
  let topCount = 0;
  for (const entry of serviceCounts.values()) {
    if (entry.count > topCount) {
      topCount = entry.count;
      mostBookedService = entry.name;
    }
  }

  const clientMap = new Map<string, ClientDirectoryEntry>();
  for (const booking of store.bookings) {
    const key = booking.clientEmail.toLowerCase();
    const firstService = booking.items.find((i) => i.kind === 'service')?.name || {
      en: 'Salon Ritual',
      ar: 'جلسة تجميل',
    };
    const existing = clientMap.get(key);
    if (existing) {
      existing.visitsCount += 1;
      existing.totalSpentSar += booking.totalSar;
      if (booking.date >= existing.lastVisitDate) {
        existing.lastVisitDate = booking.date;
        existing.preferredLocation = booking.location;
      }
    } else {
      clientMap.set(key, {
        email: booking.clientEmail,
        name: booking.clientName,
        nameLocalized: booking.clientNameLocalized,
        phone: booking.clientPhone,
        visitsCount: 1,
        totalSpentSar: booking.totalSar,
        lastVisitDate: booking.date,
        favoriteService: firstService,
        preferredLocation: booking.location,
      });
    }
  }

  const clients = Array.from(clientMap.values()).sort((a, b) => b.totalSpentSar - a.totalSpentSar);

  return {
    bookings: store.bookings,
    rsvps: store.rsvps,
    emailLogs: store.emailLogs.slice(0, 25),
    clients,
    metrics: {
      todayBookedClients: activeToday.length,
      todayExpectedRevenueSar,
      inSalonCount,
      homeServiceCount,
      mostBookedService,
      totalRsvps: store.rsvps.length,
    },
  };
}

function buildOfflineEmailPreview(
  to: string,
  trigger: EmailNotificationPreview['trigger'],
  language: Language,
  subject: LocalizedText,
  summary: LocalizedText,
  referenceCode?: string
): EmailNotificationPreview {
  return {
    id: `em-${randomHex(4)}`,
    to,
    trigger,
    language,
    subject,
    summary,
    sentAt: new Date().toISOString(),
    mode: 'simulation',
    referenceCode,
  };
}

function parseJsonBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    const parsed = JSON.parse(init.body);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function extractBearerToken(init?: RequestInit): string {
  const headers = init?.headers;
  if (!headers) return '';
  let auth = '';
  if (headers instanceof Headers) {
    auth = headers.get('Authorization') || headers.get('authorization') || '';
  } else if (Array.isArray(headers)) {
    const found = headers.find(([k]) => k.toLowerCase() === 'authorization');
    auth = found ? found[1] : '';
  } else {
    const record = headers as Record<string, string>;
    auth = record.Authorization || record.authorization || '';
  }
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
}

function checkLocalAdminAuth(init?: RequestInit): boolean {
  const token = extractBearerToken(init);
  if (!token) return false;
  if (!offlineAdminToken) {
    // Allow already-issued in-memory token to continue working seamlessly if backend drops mid-session
    offlineAdminToken = token;
    return true;
  }
  return token === offlineAdminToken;
}

function handleLocalApiRequest(rawUrl: string, init?: RequestInit): Response {
  const method = (init?.method || 'GET').toUpperCase();
  const parsedUrl = new URL(rawUrl, window.location.origin);
  const pathname = parsedUrl.pathname;
  const body = parseJsonBody(init);
  const store = loadLocalStore();

  // 1. Public Catalog State
  if (method === 'GET' && pathname === '/api/state') {
    return jsonResponse(buildPublicState(store));
  }

  // 2. Booking Lookup by Reference Code
  const bookingLookupMatch = /^\/api\/bookings\/([^/]+)$/.exec(pathname);
  if (method === 'GET' && bookingLookupMatch) {
    const code = sanitizeText(decodeURIComponent(bookingLookupMatch[1]), 20).toUpperCase();
    const booking = store.bookings.find((b) => b.referenceCode.toUpperCase() === code);
    if (!booking) {
      return jsonResponse({ error: 'Booking reference not found.' }, 404);
    }
    return jsonResponse({ booking });
  }

  // 3. Create Booking
  if (method === 'POST' && pathname === '/api/bookings') {
    const clientName = sanitizeText(body.clientName, 100);
    const clientPhone = sanitizeText(body.clientPhone, 30);
    const clientEmail = sanitizeText(body.clientEmail, 160).toLowerCase();
    const language: Language = body.language === 'ar' ? 'ar' : 'en';
    const location: BookingLocation = body.location === 'home_service' ? 'home_service' : 'in_salon';
    const madinahDistrictId =
      location === 'home_service' ? sanitizeText(body.madinahDistrictId, 40) : undefined;
    const madinahDistrictLocalized =
      location === 'home_service' && madinahDistrictId
        ? MADINAH_DISTRICT_MAP[madinahDistrictId]
        : undefined;
    const addressNotes =
      location === 'home_service' ? sanitizeText(body.addressNotes, 200) : undefined;
    const date = sanitizeText(body.date, 20);
    const rawSlot = sanitizeText(body.timeSlotId, 20);
    const timeSlotId = ALLOWED_SLOTS.includes(rawSlot) ? rawSlot : '13:00';
    const specialistId = sanitizeText(body.specialistId, 40) || 'any';

    const serviceIds = Array.isArray(body.serviceIds)
      ? body.serviceIds.filter((id): id is string => typeof id === 'string')
      : [];
    const productItems = Array.isArray(body.productItems)
      ? body.productItems.filter(
          (p): p is { id: string; quantity: number } =>
            Boolean(p && typeof p === 'object' && typeof (p as { id?: unknown }).id === 'string')
        )
      : [];

    if (!clientName || clientName.length < 2) {
      return jsonResponse(
        { error: language === 'ar' ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.' },
        400
      );
    }
    if (!clientPhone || clientPhone.length < 7) {
      return jsonResponse(
        {
          error:
            language === 'ar' ? 'يرجى إدخال رقم جوال صحيح.' : 'Please enter a valid mobile number.',
        },
        400
      );
    }
    if (!isValidEmail(clientEmail)) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى إدخال بريد إلكتروني صحيح.'
              : 'Please enter a valid email address.',
        },
        400
      );
    }
    if (!date) {
      return jsonResponse(
        { error: language === 'ar' ? 'يرجى اختيار التاريخ.' : 'Please select a date.' },
        400
      );
    }
    if (serviceIds.length === 0 && productItems.length === 0) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى اختيار خدمة واحدة على الأقل.'
              : 'Please select at least one service or product.',
        },
        400
      );
    }
    if (location === 'home_service' && !madinahDistrictLocalized) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى اختيار الحي في المدينة المنورة.'
              : 'Please select your Madinah district.',
        },
        400
      );
    }

    const snapshots: BookingItemSnapshot[] = [];
    let totalDurationMins = 0;
    let itemsTotalSar = 0;

    for (const sId of serviceIds) {
      const srv = store.services.find((s) => s.id === sId);
      if (srv) {
        snapshots.push({
          id: srv.id,
          kind: 'service',
          name: srv.name,
          priceSar: srv.priceSar,
          durationMins: srv.durationMins,
          quantity: 1,
        });
        totalDurationMins += srv.durationMins;
        itemsTotalSar += srv.priceSar;
      }
    }

    for (const pItem of productItems) {
      const prd = store.products.find((p) => p.id === pItem.id && p.inStock);
      const qty = Math.max(1, Math.min(5, Math.floor(Number(pItem.quantity) || 1)));
      if (prd) {
        snapshots.push({
          id: prd.id,
          kind: 'product',
          name: prd.name,
          priceSar: prd.priceSar,
          durationMins: 0,
          quantity: qty,
        });
        itemsTotalSar += prd.priceSar * qty;
      }
    }

    if (snapshots.length === 0) {
      return jsonResponse({ error: 'Selected items are no longer available.' }, 400);
    }

    const matchedSpecialist =
      specialistId !== 'any'
        ? store.specialists.find((s) => s.id === specialistId && s.available)
        : store.specialists.find((s) => s.available);

    const resolvedSpecialistId = matchedSpecialist?.id || 'any';
    const resolvedSpecialistName = matchedSpecialist
      ? matchedSpecialist.name
      : { en: 'First Available Senior Specialist', ar: 'أقرب خبيرة متاحة' };

    const homeServiceFeeSar = location === 'home_service' ? HOME_SERVICE_FEE_SAR : 0;
    const totalSar = itemsTotalSar + homeServiceFeeSar;
    const nowIso = new Date().toISOString();
    const refCode = `LYN-${2400 + store.bookings.length + Math.floor(Math.random() * 50 + 1)}`;

    const newBooking: Booking = {
      id: `bk-${randomHex(4)}`,
      referenceCode: refCode,
      clientName,
      clientPhone,
      clientEmail,
      language,
      location,
      madinahDistrictId,
      madinahDistrictLocalized,
      addressNotes,
      specialistId: resolvedSpecialistId,
      specialistName: resolvedSpecialistName,
      date,
      timeSlotId,
      items: snapshots,
      totalDurationMins: totalDurationMins || 45,
      totalSar,
      homeServiceFeeSar,
      status: 'confirmed',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note:
            location === 'home_service' && madinahDistrictLocalized
              ? {
                  en: `Private Home Service confirmed for ${madinahDistrictLocalized.en}`,
                  ar: `تم تأكيد الخدمة المنزلية لـ${madinahDistrictLocalized.ar}`,
                }
              : {
                  en: 'Appointment confirmed at Al-Sultana Sanctuary, Madinah',
                  ar: 'تم تأكيد الموعد في فرع سلطانة، المدينة المنورة',
                },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const emailPreview = buildOfflineEmailPreview(
      clientEmail,
      'booking_created',
      language,
      {
        en: `Appointment Confirmed — Layan Beauty Lounge (${refCode})`,
        ar: `تأكيد حجزكِ في صالون ليان للتجميل (${refCode})`,
      },
      {
        en: `We look forward to welcoming you on ${date} with ${resolvedSpecialistName.en}.`,
        ar: `يسعدنا استقبالكِ بتاريخ ${date} مع ${resolvedSpecialistName.ar}.`,
      },
      refCode
    );

    store.bookings.unshift(newBooking);
    store.emailLogs.unshift(emailPreview);
    saveLocalStore(store);
    emitLocalEvent({
      type: 'booking_created',
      referenceCode: newBooking.referenceCode,
      status: newBooking.status,
    });

    return jsonResponse({ booking: newBooking, emailPreview }, 201);
  }

  // 4. Event RSVP
  if (method === 'POST' && pathname === '/api/events/rsvp') {
    const promotionId = sanitizeText(body.promotionId, 60);
    const clientName = sanitizeText(body.clientName, 100);
    const clientPhone = sanitizeText(body.clientPhone, 30);
    const clientEmail = sanitizeText(body.clientEmail, 160).toLowerCase();
    const guests = Math.max(1, Math.min(6, Math.floor(Number(body.guests) || 1)));
    const language: Language = body.language === 'ar' ? 'ar' : 'en';

    const promo = store.promotions.find((p) => p.id === promotionId && p.active);
    if (!promo) {
      return jsonResponse({ error: 'Selected offer or event was not found.' }, 404);
    }
    if (!clientName || clientName.length < 2 || !clientPhone || !isValidEmail(clientEmail)) {
      return jsonResponse({ error: 'Please enter a valid name, mobile number, and email.' }, 400);
    }

    const rsvp: EventRsvp = {
      id: `rsvp-${randomHex(4)}`,
      promotionId: promo.id,
      promotionTitle: promo.title,
      clientName,
      clientPhone,
      clientEmail,
      guests,
      language,
      createdAt: new Date().toISOString(),
    };

    promo.rsvpCount += guests;
    store.rsvps.unshift(rsvp);

    const emailPreview = buildOfflineEmailPreview(
      clientEmail,
      'event_rsvp',
      language,
      {
        en: `VIP Event Invitation Confirmed — ${promo.title.en}`,
        ar: `تأكيد دعوتكِ الخاصة — ${promo.title.ar}`,
      },
      {
        en: `Reserved ${guests} seat(s) for ${clientName} at Layan Beauty Lounge, Al-Sultana.`,
        ar: `تم حجز ${guests} مقعد باسم ${clientName} في صالون ليان للتجميل — حي سلطانة.`,
      }
    );
    store.emailLogs.unshift(emailPreview);
    saveLocalStore(store);
    emitLocalEvent({ type: 'catalog_updated' });

    return jsonResponse({ rsvp, emailPreview }, 201);
  }

  // 5. Public Reviews Submission
  if (method === 'POST' && pathname === '/api/reviews') {
    const language: Language = body.language === 'ar' ? 'ar' : 'en';
    const authorName = sanitizeText(body.authorName, 80);
    const quote = sanitizeText(body.quote, 600);
    const category = body.category as ServiceCategory;
    const serviceId = sanitizeText(body.serviceId, 60);
    const bookingCode = sanitizeText(body.bookingCode, 20).toUpperCase();
    const ratingRaw = Number(body.rating);
    const rating = Number.isInteger(ratingRaw) ? ratingRaw : Math.round(ratingRaw);

    if (!authorName || authorName.length < 2) {
      return jsonResponse(
        { error: language === 'ar' ? 'يرجى إدخال اسمكِ الكريم.' : 'Please enter your name.' },
        400
      );
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى اختيار تصنيف الخدمة.'
              : 'Please select a valid service category.',
        },
        400
      );
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى اختيار تقييم من نجمة إلى خمس نجوم.'
              : 'Please select a star rating between 1 and 5.',
        },
        400
      );
    }
    if (!quote || quote.length < 10) {
      return jsonResponse(
        {
          error:
            language === 'ar'
              ? 'يرجى كتابة تجربتكِ بما لا يقل عن عشرة أحرف.'
              : 'Please share at least 10 characters about your experience.',
        },
        400
      );
    }

    let beforePhotoUrl: string | undefined;
    let afterPhotoUrl: string | undefined;
    if (typeof body.beforePhotoDataUrl === 'string' && body.beforePhotoDataUrl.trim()) {
      if (!isValidSafeDataImage(body.beforePhotoDataUrl)) {
        return jsonResponse({ error: 'Only JPEG, PNG, or WebP images under 2.5 MB are accepted.' }, 400);
      }
      beforePhotoUrl = body.beforePhotoDataUrl.trim();
    }
    if (typeof body.afterPhotoDataUrl === 'string' && body.afterPhotoDataUrl.trim()) {
      if (!isValidSafeDataImage(body.afterPhotoDataUrl)) {
        return jsonResponse({ error: 'Only JPEG, PNG, or WebP images under 2.5 MB are accepted.' }, 400);
      }
      afterPhotoUrl = body.afterPhotoDataUrl.trim();
    }

    const matchedService = serviceId
      ? store.services.find((s) => s.id === serviceId)
      : undefined;
    const serviceTag: LocalizedText = matchedService
      ? matchedService.name
      : CATEGORY_FALLBACK_LABELS[category];

    const hasVerifiedBooking =
      Boolean(bookingCode) &&
      store.bookings.some((b) => b.referenceCode.toUpperCase() === bookingCode);

    const newReview: ReviewItem = {
      id: `rev-${randomHex(4)}`,
      author: { en: authorName, ar: authorName },
      serviceTag,
      category,
      rating,
      dateLabel: { en: 'Just now', ar: 'الآن' },
      createdAt: new Date().toISOString(),
      quote: { en: quote, ar: quote },
      source: hasVerifiedBooking ? 'verified_visit' : 'guest',
      verifiedGoogle: false,
      beforePhotoUrl,
      afterPhotoUrl,
    };

    store.reviews.unshift(newReview);
    saveLocalStore(store);
    emitLocalEvent({ type: 'catalog_updated' });
    return jsonResponse({ review: newReview }, 201);
  }

  // 6. Admin Login (Offline Serverless Fallback)
  if (method === 'POST' && pathname === '/api/admin/login') {
    offlineAdminToken = `offline-${randomHex(16)}`;
    return jsonResponse({
      token: offlineAdminToken,
      ownerName: { en: 'Layan Al-Harbi', ar: 'ليان الحربي' },
    });
  }

  // Protected Admin Endpoints (Offline Store)
  if (pathname.startsWith('/api/admin/')) {
    if (!checkLocalAdminAuth(init)) {
      return jsonResponse({ error: 'Admin authentication required.' }, 401);
    }

    if (method === 'GET' && pathname === '/api/admin/overview') {
      return jsonResponse({
        ...buildAdminOverview(store),
        salonWhatsApp: store.salonWhatsApp || DEFAULT_SALON_WHATSAPP,
        services: store.services,
        promotions: store.promotions,
        specialists: store.specialists,
      });
    }

    if (method === 'PATCH' && pathname === '/api/admin/settings') {
      const raw = sanitizeText(body.salonWhatsApp, 30);
      const digits = raw.replace(/[^\d]/g, '');
      if (digits.length < 8 || digits.length > 15) {
        return jsonResponse(
          { error: 'Please enter a valid WhatsApp number with country code (e.g. 9665XXXXXXXX).' },
          400
        );
      }
      store.salonWhatsApp = digits;
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ salonWhatsApp: store.salonWhatsApp });
    }

    if (method === 'POST' && pathname === '/api/admin/upload-image') {
      if (!isValidSafeDataImage(body.dataUrl)) {
        return jsonResponse({ error: 'Please upload a valid JPEG, PNG, or WebP image under 2.5 MB.' }, 400);
      }
      return jsonResponse({ imageUrl: body.dataUrl.trim() }, 201);
    }

    const statusMatch = /^\/api\/admin\/bookings\/([^/]+)\/status$/.exec(pathname);
    if (method === 'PATCH' && statusMatch) {
      const bookingId = sanitizeText(decodeURIComponent(statusMatch[1]), 60);
      const status = body.status as BookingStatus;
      const newDate = sanitizeText(body.date, 20);
      const newSlot = sanitizeText(body.timeSlotId, 20);

      if (!ALLOWED_STATUSES.includes(status)) {
        return jsonResponse({ error: 'Invalid booking status.' }, 400);
      }
      const booking = store.bookings.find((b) => b.id === bookingId);
      if (!booking) {
        return jsonResponse({ error: 'Booking not found.' }, 404);
      }

      booking.status = status;
      if (status === 'rescheduled') {
        if (newDate) booking.date = newDate;
        if (ALLOWED_SLOTS.includes(newSlot)) booking.timeSlotId = newSlot;
      }

      const nowIso = new Date().toISOString();
      booking.updatedAt = nowIso;
      const districtEn = booking.madinahDistrictLocalized?.en || 'Madinah';
      const districtAr = booking.madinahDistrictLocalized?.ar || 'المدينة المنورة';

      const noteByStatus: Record<BookingStatus, LocalizedText> = {
        confirmed: {
          en: 'Booking confirmed by salon reception',
          ar: 'تم تأكيد الحجز من استقبال الصالون',
        },
        preparing: {
          en: `${booking.specialistName.en} assigned and preparing session`,
          ar: `الخبيرة ${booking.specialistName.ar} تستعد للجلسة`,
        },
        ready_or_en_route:
          booking.location === 'home_service'
            ? {
                en: `${booking.specialistName.en} is en route to ${districtEn}`,
                ar: `الخبيرة ${booking.specialistName.ar} في طريقها إلى ${districtAr}`,
              }
            : {
                en: 'Your private sanctuary suite is warm and ready',
                ar: 'جناحكِ الخاص جاهز لاستقبالكِ الآن',
              },
        completed: {
          en: 'Session completed — thank-you and review invite sent',
          ar: 'اكتملت الجلسة — تم إرسال الشكر ورابط التقييم',
        },
        rescheduled: {
          en: `Rescheduled to ${booking.date}`,
          ar: `تمت إعادة الجدولة إلى ${booking.date}`,
        },
      };

      booking.statusHistory.push({
        status,
        timestamp: nowIso,
        note: noteByStatus[status],
      });

      const emailPreview = buildOfflineEmailPreview(
        booking.clientEmail,
        'status_updated',
        booking.language,
        {
          en: `Booking Update (${booking.referenceCode}) — Layan Beauty Lounge`,
          ar: `تحديث حالة الحجز (${booking.referenceCode}) — صالون ليان للتجميل`,
        },
        noteByStatus[status],
        booking.referenceCode
      );
      store.emailLogs.unshift(emailPreview);
      saveLocalStore(store);
      emitLocalEvent({
        type: 'booking_updated',
        referenceCode: booking.referenceCode,
        status: booking.status,
      });

      return jsonResponse({ booking, emailPreview });
    }

    if (method === 'POST' && pathname === '/api/admin/services') {
      const category = body.category as ServiceCategory;
      const nameEn = sanitizeText(body.nameEn, 120);
      const nameAr = sanitizeText(body.nameAr, 120);
      const descEn = sanitizeText(body.descEn, 360);
      const descAr = sanitizeText(body.descAr, 360);
      const durationMins = Math.max(15, Math.min(480, Math.round(Number(body.durationMins) || 60)));
      const priceSar = Math.max(20, Math.min(25000, Math.round(Number(body.priceSar) || 250)));
      const isSpecialOffer = Boolean(body.isSpecialOffer);
      const isHomeEligible = Boolean(body.isHomeEligible);
      const imageUrl = isValidImageUrl(body.imageUrl) ? body.imageUrl : IMAGES.keratinSilk;

      if (!ALLOWED_CATEGORIES.includes(category) || !nameEn || !nameAr) {
        return jsonResponse(
          { error: 'Please provide category and both English and Arabic titles.' },
          400
        );
      }

      const newService: SalonService = {
        id: `srv-${randomHex(4)}`,
        category,
        name: { en: nameEn, ar: nameAr },
        description: {
          en:
            descEn ||
            'Bespoke luxury sanctuary ritual performed by our master female specialists in Madinah.',
          ar: descAr || 'جلسة عناية فاخرة بإشراف خبيراتنا المختصات في ملاذ ليان بالمدينة المنورة.',
        },
        durationMins,
        priceSar,
        isSpecialOffer,
        offerLabel: isSpecialOffer ? { en: 'Special Offer', ar: 'عرض خاص' } : undefined,
        isHomeEligible,
        imageUrl,
      };

      store.services.unshift(newService);
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ service: newService }, 201);
    }

    const serviceIdMatch = /^\/api\/admin\/services\/([^/]+)$/.exec(pathname);
    if (serviceIdMatch && method === 'PATCH') {
      const id = sanitizeText(decodeURIComponent(serviceIdMatch[1]), 60);
      const srv = store.services.find((s) => s.id === id);
      if (!srv) return jsonResponse({ error: 'Service not found.' }, 404);

      if (
        typeof body.category === 'string' &&
        ALLOWED_CATEGORIES.includes(body.category as ServiceCategory)
      ) {
        srv.category = body.category as ServiceCategory;
      }
      if (typeof body.nameEn === 'string' && body.nameEn.trim()) {
        srv.name.en = sanitizeText(body.nameEn, 120);
      }
      if (typeof body.nameAr === 'string' && body.nameAr.trim()) {
        srv.name.ar = sanitizeText(body.nameAr, 120);
      }
      if (typeof body.descEn === 'string' && body.descEn.trim()) {
        srv.description.en = sanitizeText(body.descEn, 360);
      }
      if (typeof body.descAr === 'string' && body.descAr.trim()) {
        srv.description.ar = sanitizeText(body.descAr, 360);
      }
      if (body.priceSar !== undefined) {
        const p = Math.round(Number(body.priceSar));
        if (Number.isFinite(p) && p >= 20 && p <= 25000) srv.priceSar = p;
      }
      if (body.durationMins !== undefined) {
        const d = Math.round(Number(body.durationMins));
        if (Number.isFinite(d) && d >= 15 && d <= 480) srv.durationMins = d;
      }
      if (typeof body.isSpecialOffer === 'boolean') {
        srv.isSpecialOffer = body.isSpecialOffer;
        srv.offerLabel = srv.isSpecialOffer ? { en: 'Special Offer', ar: 'عرض خاص' } : undefined;
      }
      if (typeof body.isHomeEligible === 'boolean') {
        srv.isHomeEligible = body.isHomeEligible;
      }
      if (isValidImageUrl(body.imageUrl)) {
        srv.imageUrl = body.imageUrl;
      }

      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ service: srv });
    }

    if (serviceIdMatch && method === 'DELETE') {
      const id = sanitizeText(decodeURIComponent(serviceIdMatch[1]), 60);
      const idx = store.services.findIndex((s) => s.id === id);
      if (idx === -1) return jsonResponse({ error: 'Service not found.' }, 404);
      store.services.splice(idx, 1);
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ deleted: true });
    }

    if (method === 'POST' && pathname === '/api/admin/promotions') {
      const type = body.type as PromotionType;
      const titleEn = sanitizeText(body.titleEn, 120);
      const titleAr = sanitizeText(body.titleAr, 120);
      const subtitleEn = sanitizeText(body.subtitleEn, 140);
      const subtitleAr = sanitizeText(body.subtitleAr, 140);
      const descEn = sanitizeText(body.descEn, 380);
      const descAr = sanitizeText(body.descAr, 380);
      const priceSar =
        body.priceSar !== undefined && body.priceSar !== ''
          ? Math.max(0, Math.round(Number(body.priceSar)))
          : undefined;
      const discountNoteEn = sanitizeText(body.discountNoteEn, 60);
      const discountNoteAr = sanitizeText(body.discountNoteAr, 60);
      const eventDateEn = sanitizeText(body.eventDateEn, 80);
      const eventDateAr = sanitizeText(body.eventDateAr, 80);
      const imageUrl = isValidImageUrl(body.imageUrl) ? body.imageUrl : IMAGES.bridalRoyal;

      if (!ALLOWED_PROMO_TYPES.includes(type) || !titleEn || !titleAr) {
        return jsonResponse(
          { error: 'Please provide offer type and English and Arabic titles.' },
          400
        );
      }

      const promo: PromotionEvent = {
        id: `prm-${randomHex(4)}`,
        type,
        title: { en: titleEn, ar: titleAr },
        subtitle: {
          en: subtitleEn || 'Limited Seasonal Privilege — Madinah',
          ar: subtitleAr || 'عرض موسمي محدود — المدينة المنورة',
        },
        description: {
          en: descEn || 'Curated exclusively for Layan Beauty Lounge guests.',
          ar: descAr || 'مصمم خصيصاً لضيفات صالون ليان للتجميل.',
        },
        priceSar,
        discountNote:
          discountNoteEn || discountNoteAr
            ? { en: discountNoteEn || 'Limited Offer', ar: discountNoteAr || 'عرض محدود' }
            : undefined,
        eventDate: eventDateEn || eventDateAr ? { en: eventDateEn, ar: eventDateAr } : undefined,
        imageUrl,
        rsvpCount: 0,
        active: true,
      };

      store.promotions.unshift(promo);
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ promotion: promo }, 201);
    }

    const promoIdMatch = /^\/api\/admin\/promotions\/([^/]+)$/.exec(pathname);
    if (promoIdMatch && method === 'PATCH') {
      const id = sanitizeText(decodeURIComponent(promoIdMatch[1]), 60);
      const promo = store.promotions.find((p) => p.id === id);
      if (!promo) return jsonResponse({ error: 'Promotion not found.' }, 404);
      if (typeof body.active === 'boolean') promo.active = body.active;
      if (typeof body.titleEn === 'string' && body.titleEn.trim()) {
        promo.title.en = sanitizeText(body.titleEn, 120);
      }
      if (typeof body.titleAr === 'string' && body.titleAr.trim()) {
        promo.title.ar = sanitizeText(body.titleAr, 120);
      }
      if (body.priceSar !== undefined && body.priceSar !== '') {
        const p = Math.round(Number(body.priceSar));
        if (Number.isFinite(p) && p >= 0) promo.priceSar = p;
      }
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ promotion: promo });
    }

    if (promoIdMatch && method === 'DELETE') {
      const id = sanitizeText(decodeURIComponent(promoIdMatch[1]), 60);
      const idx = store.promotions.findIndex((p) => p.id === id);
      if (idx === -1) return jsonResponse({ error: 'Promotion not found.' }, 404);
      store.promotions.splice(idx, 1);
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ deleted: true });
    }

    const specIdMatch = /^\/api\/admin\/specialists\/([^/]+)$/.exec(pathname);
    if (specIdMatch && method === 'PATCH') {
      const id = sanitizeText(decodeURIComponent(specIdMatch[1]), 60);
      const specialist = store.specialists.find((s) => s.id === id);
      if (!specialist) return jsonResponse({ error: 'Specialist not found.' }, 404);
      if (typeof body.available === 'boolean') {
        specialist.available = body.available;
      }
      saveLocalStore(store);
      emitLocalEvent({ type: 'catalog_updated' });
      return jsonResponse({ specialist });
    }
  }

  return jsonResponse({ error: 'Not found.' }, 404);
}

/**
 * Resilient API client:
 * - Tries the live Express/Vercel `/api/*` backend with a short timeout.
 * - Preserves real backend JSON responses (including 400/401/403/404 validation & auth errors).
 * - If the backend is unreachable, times out, returns 5xx, or returns non-JSON HTML (static hosting),
 *   seamlessly falls back to the persisted browser `localStorage` salon store so the app never breaks.
 */
export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  if (preferOfflineStore) {
    return handleLocalApiRequest(url, init);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    // A genuine JSON response from our backend (2xx, 400, 401, 403, 404, 429) is always authoritative
    if (isJson && res.status < 500) {
      return res;
    }

    // Non-JSON HTML 404/405 (static host without API) or 5xx gateway error -> switch to offline store
    preferOfflineStore = true;
    return handleLocalApiRequest(url, init);
  } catch {
    window.clearTimeout(timeoutId);
    preferOfflineStore = true;
    return handleLocalApiRequest(url, init);
  }
}

export function getInitialLocalCatalog(): PublicCatalogState {
  return buildPublicState(loadLocalStore());
}

/**
 * Subscribes to live salon updates via SSE when online AND localStorage/CustomEvent
 * when running offline/serverless or across browser tabs.
 */
export function subscribeSalonEvents(
  onEvent: (msg: { type?: string; referenceCode?: string; status?: string }) => void
): () => void {
  const handleLocal = (e: Event) => {
    const detail = (e as CustomEvent<{ type?: string; referenceCode?: string; status?: string }>)
      .detail;
    if (detail) onEvent(detail);
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_STORE_KEY) {
      onEvent({ type: 'catalog_updated' });
    }
  };

  window.addEventListener(LOCAL_EVENT_NAME, handleLocal);
  window.addEventListener('storage', handleStorage);

  let es: EventSource | null = null;
  if (!preferOfflineStore && typeof EventSource !== 'undefined') {
    try {
      es = new EventSource('/api/events/stream');
      es.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            referenceCode?: string;
            status?: string;
          };
          onEvent(msg);
        } catch {
          // ignore keepalive frames
        }
      };
      es.onerror = () => {
        // Close cleanly if SSE is unsupported on static/serverless hosting
        es?.close();
        es = null;
      };
    } catch {
      es = null;
    }
  }

  return () => {
    window.removeEventListener(LOCAL_EVENT_NAME, handleLocal);
    window.removeEventListener('storage', handleStorage);
    es?.close();
  };
}
