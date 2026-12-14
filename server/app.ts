import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  createInitialStore,
  DEFAULT_SALON_WHATSAPP,
  getTodayIsoDate,
  HOME_SERVICE_FEE_SAR,
  IMAGES,
  STORE_SCHEMA_VERSION,
  type SalonStoreData,
} from './data.ts';
import {
  sendBookingConfirmationEmail,
  sendBookingStatusEmail,
  sendEventRsvpEmail,
} from './email.ts';
import type {
  AdminOverviewResponse,
  Booking,
  BookingItemSnapshot,
  BookingLocation,
  BookingStatus,
  ClientDirectoryEntry,
  EventRsvp,
  Language,
  LocalizedText,
  PromotionEvent,
  PromotionType,
  PublicCatalogState,
  ReviewItem,
  SalonService,
  ServiceCategory,
} from '../src/types.ts';

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.resolve(os.tmpdir(), 'layan-salon-data')
  : path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'salon-store.json');

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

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

const ALLOWED_SLOTS = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00', '20:30'];

function isValidImageUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('/uploads/')) return true;
  if (IS_SERVERLESS && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

const CATEGORY_FALLBACK_LABELS: Record<ServiceCategory, LocalizedText> = {
  bridal_makeup: { en: 'Bridal & Makeup', ar: 'العرائس والمكياج' },
  hair: { en: 'Hair & Color', ar: 'الشعر والصبغات' },
  hammam_spa: { en: 'Moroccan Hammam', ar: 'الحمام المغربي' },
  nails: { en: 'Nails & Pedicure', ar: 'الأظافر والبديكير' },
  skincare: { en: 'Facials & Skin', ar: 'العناية بالبشرة' },
  home_service: { en: 'Private At-Home Service', ar: 'الخدمة المنزلية الخاصة' },
};

function matchesImageMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === 'jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === 'png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === 'webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function saveValidatedUploadImage(
  dataUrl: unknown,
  prefix: 'srv' | 'rev'
): { imageUrl?: string; error?: string } {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) {
    return { error: 'Please upload a valid JPEG, PNG, or WebP image.' };
  }
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    return { error: 'Only JPEG, PNG, or WebP images are accepted.' };
  }

  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 2.5 * 1024 * 1024) {
    return { error: 'Each image file must be under 2.5 MB.' };
  }
  if (!matchesImageMagicBytes(buffer, ext)) {
    return { error: 'Uploaded image data does not match its declared format.' };
  }

  if (IS_SERVERLESS) {
    return { imageUrl: dataUrl.trim() };
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const fileName = `${prefix}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    return { error: 'Invalid upload destination.' };
  }

  fs.writeFileSync(resolvedPath, buffer);
  return { imageUrl: `/uploads/${fileName}` };
}

const reviewRateTracker = new Map<string, number[]>();

function isReviewRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const recent = (reviewRateTracker.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 10) {
    reviewRateTracker.set(ip, recent);
    return true;
  }
  recent.push(now);
  reviewRateTracker.set(ip, recent);
  return false;
}

function loadStore(): SalonStoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as SalonStoreData;
      if (
        parsed &&
        parsed.schemaVersion === STORE_SCHEMA_VERSION &&
        Array.isArray(parsed.services) &&
        Array.isArray(parsed.bookings)
      ) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Store] Failed to load existing store, initializing fresh seed:', err);
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(data: SalonStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('[Store] Persist error:', err);
  }
}

let store: SalonStoreData = loadStore();

const sseClients = new Set<Response>();

function broadcastEvent(payload: Record<string, unknown>): void {
  const message = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(message);
    } catch {
      sseClients.delete(client);
    }
  }
}

function issueAdminToken(): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  const payload = Buffer.from(JSON.stringify({ role: 'owner', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function getPublicState(): PublicCatalogState {
  return {
    services: store.services,
    products: store.products,
    specialists: store.specialists,
    promotions: store.promotions.filter((p) => p.active),
    reviews: store.reviews,
    lookbook: store.lookbook,
    salonWhatsApp: store.salonWhatsApp || DEFAULT_SALON_WHATSAPP,
    resendConfigured: Boolean(
      process.env.RESEND_API_KEY?.trim() && process.env.RESEND_API_KEY.trim() !== 'MY_RESEND_API_KEY'
    ),
    adminPasscodeRequired: Boolean(process.env.ADMIN_PASSCODE?.trim()),
  };
}

function buildAdminOverview(): AdminOverviewResponse {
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

function generateBookingRef(): string {
  const num = 2400 + store.bookings.length + Math.floor(Math.random() * 50 + 1);
  return `LYN-${num}`;
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '7mb' }));

  // Serve validated uploaded photos safely with nosniff when filesystem storage is available
  try {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    app.use(
      '/uploads',
      express.static(UPLOADS_DIR, {
        maxAge: '7d',
        dotfiles: 'deny',
        setHeaders: (res) => {
          res.setHeader('X-Content-Type-Options', 'nosniff');
        },
      })
    );
  } catch {
    // Ignore on strictly read-only runtimes
  }

  // SSE stream for real-time storefront & tracker updates
  app.get('/api/events/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    if (IS_SERVERLESS) {
      res.end();
      return;
    }

    sseClients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json(getPublicState());
  });

  app.get('/api/bookings/:referenceCode', (req, res) => {
    const code = sanitizeText(req.params.referenceCode, 20).toUpperCase();
    const booking = store.bookings.find((b) => b.referenceCode.toUpperCase() === code);
    if (!booking) {
      res.status(404).json({ error: 'Booking reference not found.' });
      return;
    }
    res.json({ booking });
  });

  app.post('/api/bookings', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const clientName = sanitizeText(body.clientName, 100);
      const clientPhone = sanitizeText(body.clientPhone, 30);
      const clientEmail = sanitizeText(body.clientEmail, 160).toLowerCase();
      const language: Language = body.language === 'ar' ? 'ar' : 'en';
      const location: BookingLocation =
        body.location === 'home_service' ? 'home_service' : 'in_salon';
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
        res.status(400).json({
          error: language === 'ar' ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.',
        });
        return;
      }
      if (!clientPhone || clientPhone.length < 7) {
        res.status(400).json({
          error:
            language === 'ar' ? 'يرجى إدخال رقم جوال صحيح.' : 'Please enter a valid mobile number.',
        });
        return;
      }
      if (!isValidEmail(clientEmail)) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى إدخال بريد إلكتروني صحيح.'
              : 'Please enter a valid email address.',
        });
        return;
      }
      if (!date) {
        res.status(400).json({
          error: language === 'ar' ? 'يرجى اختيار التاريخ.' : 'Please select a date.',
        });
        return;
      }
      if (serviceIds.length === 0 && productItems.length === 0) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى اختيار خدمة واحدة على الأقل.'
              : 'Please select at least one service or product.',
        });
        return;
      }
      if (location === 'home_service' && !madinahDistrictLocalized) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى اختيار الحي في المدينة المنورة.'
              : 'Please select your Madinah district.',
        });
        return;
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
        res.status(400).json({ error: 'Selected items are no longer available.' });
        return;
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

      const newBooking: Booking = {
        id: `bk-${crypto.randomBytes(4).toString('hex')}`,
        referenceCode: generateBookingRef(),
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

      store.bookings.unshift(newBooking);
      const emailPreview = await sendBookingConfirmationEmail(newBooking);
      store.emailLogs.unshift(emailPreview);
      saveStore(store);

      broadcastEvent({
        type: 'booking_created',
        referenceCode: newBooking.referenceCode,
        status: newBooking.status,
      });

      res.status(201).json({ booking: newBooking, emailPreview });
    } catch (err) {
      console.error('[POST /api/bookings] Error:', err);
      res.status(500).json({ error: 'Unable to complete booking right now.' });
    }
  });

  app.post('/api/events/rsvp', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const promotionId = sanitizeText(body.promotionId, 60);
      const clientName = sanitizeText(body.clientName, 100);
      const clientPhone = sanitizeText(body.clientPhone, 30);
      const clientEmail = sanitizeText(body.clientEmail, 160).toLowerCase();
      const guests = Math.max(1, Math.min(6, Math.floor(Number(body.guests) || 1)));
      const language: Language = body.language === 'ar' ? 'ar' : 'en';

      const promo = store.promotions.find((p) => p.id === promotionId && p.active);
      if (!promo) {
        res.status(404).json({ error: 'Selected offer or event was not found.' });
        return;
      }
      if (!clientName || clientName.length < 2 || !clientPhone || !isValidEmail(clientEmail)) {
        res.status(400).json({ error: 'Please enter a valid name, mobile number, and email.' });
        return;
      }

      const rsvp: EventRsvp = {
        id: `rsvp-${crypto.randomBytes(4).toString('hex')}`,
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

      const emailPreview = await sendEventRsvpEmail(rsvp);
      store.emailLogs.unshift(emailPreview);
      saveStore(store);

      broadcastEvent({ type: 'catalog_updated' });
      res.status(201).json({ rsvp, emailPreview });
    } catch (err) {
      console.error('[POST /api/events/rsvp] Error:', err);
      res.status(500).json({ error: 'Unable to save RSVP right now.' });
    }
  });

  // Public Client Testimonial Submission with Star Rating & Optional Before/After Photos
  app.post('/api/reviews', (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (isReviewRateLimited(clientIp)) {
        res.status(429).json({
          error: 'Too many review submissions. Please wait a few minutes before submitting again.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const language: Language = body.language === 'ar' ? 'ar' : 'en';
      const authorName = sanitizeText(body.authorName, 80);
      const quote = sanitizeText(body.quote, 600);
      const category = body.category as ServiceCategory;
      const serviceId = sanitizeText(body.serviceId, 60);
      const bookingCode = sanitizeText(body.bookingCode, 20).toUpperCase();
      const ratingRaw = Number(body.rating);
      const rating = Number.isInteger(ratingRaw) ? ratingRaw : Math.round(ratingRaw);

      if (!authorName || authorName.length < 2) {
        res.status(400).json({
          error: language === 'ar' ? 'يرجى إدخال اسمكِ الكريم.' : 'Please enter your name.',
        });
        return;
      }
      if (!ALLOWED_CATEGORIES.includes(category)) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى اختيار تصنيف الخدمة.'
              : 'Please select a valid service category.',
        });
        return;
      }
      if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى اختيار تقييم من نجمة إلى خمس نجوم.'
              : 'Please select a star rating between 1 and 5.',
        });
        return;
      }
      if (!quote || quote.length < 10) {
        res.status(400).json({
          error:
            language === 'ar'
              ? 'يرجى كتابة تجربتكِ بما لا يقل عن عشرة أحرف.'
              : 'Please share at least 10 characters about your experience.',
        });
        return;
      }

      let beforePhotoUrl: string | undefined;
      let afterPhotoUrl: string | undefined;

      if (typeof body.beforePhotoDataUrl === 'string' && body.beforePhotoDataUrl.trim()) {
        const result = saveValidatedUploadImage(body.beforePhotoDataUrl, 'rev');
        if (result.error) {
          res.status(400).json({ error: result.error });
          return;
        }
        beforePhotoUrl = result.imageUrl;
      }

      if (typeof body.afterPhotoDataUrl === 'string' && body.afterPhotoDataUrl.trim()) {
        const result = saveValidatedUploadImage(body.afterPhotoDataUrl, 'rev');
        if (result.error) {
          res.status(400).json({ error: result.error });
          return;
        }
        afterPhotoUrl = result.imageUrl;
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
        id: `rev-${crypto.randomBytes(4).toString('hex')}`,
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
      saveStore(store);
      broadcastEvent({ type: 'catalog_updated' });

      res.status(201).json({ review: newReview });
    } catch (err) {
      console.error('[POST /api/reviews] Error:', err);
      res.status(500).json({ error: 'Unable to publish your testimonial right now.' });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    const requiredPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (requiredPasscode) {
      const supplied = sanitizeText((req.body as Record<string, unknown>)?.passcode, 120);
      const a = Buffer.from(supplied);
      const b = Buffer.from(requiredPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ error: 'Invalid owner passcode.' });
        return;
      }
    }
    const token = issueAdminToken();
    res.json({ token, ownerName: { en: 'Layan Al-Harbi', ar: 'ليان الحربي' } });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      ...buildAdminOverview(),
      salonWhatsApp: store.salonWhatsApp || DEFAULT_SALON_WHATSAPP,
      services: store.services,
      promotions: store.promotions,
      specialists: store.specialists,
    });
  });

  app.patch('/api/admin/settings', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const raw = sanitizeText(body.salonWhatsApp, 30);
    const digits = raw.replace(/[^\d]/g, '');
    if (digits.length < 8 || digits.length > 15) {
      res.status(400).json({
        error: 'Please enter a valid WhatsApp number with country code (e.g. 9665XXXXXXXX).',
      });
      return;
    }
    store.salonWhatsApp = digits;
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ salonWhatsApp: store.salonWhatsApp });
  });

  app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const result = saveValidatedUploadImage(body.dataUrl, 'srv');
    if (result.error || !result.imageUrl) {
      res
        .status(400)
        .json({ error: result.error || 'Please upload a valid JPEG, PNG, or WebP image.' });
      return;
    }
    res.status(201).json({ imageUrl: result.imageUrl });
  });

  app.patch('/api/admin/bookings/:id/status', requireAdmin, async (req, res) => {
    try {
      const bookingId = sanitizeText(req.params.id, 60);
      const body = req.body as Record<string, unknown>;
      const status = body.status as BookingStatus;
      const newDate = sanitizeText(body.date, 20);
      const newSlot = sanitizeText(body.timeSlotId, 20);

      if (!ALLOWED_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid booking status.' });
        return;
      }

      const booking = store.bookings.find((b) => b.id === bookingId);
      if (!booking) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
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

      const emailPreview = await sendBookingStatusEmail(booking);
      store.emailLogs.unshift(emailPreview);
      saveStore(store);

      broadcastEvent({
        type: 'booking_updated',
        referenceCode: booking.referenceCode,
        status: booking.status,
      });

      res.json({ booking, emailPreview });
    } catch (err) {
      console.error('[PATCH /api/admin/bookings/:id/status] Error:', err);
      res.status(500).json({ error: 'Unable to update booking status.' });
    }
  });

  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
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
      res
        .status(400)
        .json({ error: 'Please provide category and both English and Arabic titles.' });
      return;
    }

    const newService: SalonService = {
      id: `srv-${crypto.randomBytes(4).toString('hex')}`,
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
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.status(201).json({ service: newService });
  });

  app.patch('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const srv = store.services.find((s) => s.id === id);
    if (!srv) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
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

    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ service: srv });
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const idx = store.services.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    store.services.splice(idx, 1);
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ deleted: true });
  });

  app.post('/api/admin/promotions', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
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
      res.status(400).json({ error: 'Please provide offer type and English and Arabic titles.' });
      return;
    }

    const promo: PromotionEvent = {
      id: `prm-${crypto.randomBytes(4).toString('hex')}`,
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
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.status(201).json({ promotion: promo });
  });

  app.patch('/api/admin/promotions/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const promo = store.promotions.find((p) => p.id === id);
    if (!promo) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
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

    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ promotion: promo });
  });

  app.delete('/api/admin/promotions/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const idx = store.promotions.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    store.promotions.splice(idx, 1);
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ deleted: true });
  });

  app.patch('/api/admin/specialists/:id', requireAdmin, (req, res) => {
    const id = sanitizeText(req.params.id, 60);
    const specialist = store.specialists.find((s) => s.id === id);
    if (!specialist) {
      res.status(404).json({ error: 'Specialist not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (typeof body.available === 'boolean') {
      specialist.available = body.available;
    }
    saveStore(store);
    broadcastEvent({ type: 'catalog_updated' });
    res.json({ specialist });
  });

  return app;
}
