export type Language = 'en' | 'ar';

export type ServiceCategory =
  | 'hair'
  | 'bridal_makeup'
  | 'hammam_spa'
  | 'nails'
  | 'skincare'
  | 'home_service';

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface SalonService {
  id: string;
  category: ServiceCategory;
  name: LocalizedText;
  description: LocalizedText;
  durationMins: number;
  priceSar: number;
  isSpecialOffer: boolean;
  offerLabel?: LocalizedText;
  isHomeEligible: boolean;
  imageUrl: string;
}

export interface HomeCareProduct {
  id: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  size: LocalizedText;
  priceSar: number;
  imageUrl: string;
  inStock: boolean;
}

export type PortraitVariant = 'reem' | 'nora' | 'sara' | 'lujain';

export interface Specialist {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  specialty: LocalizedText;
  signatureQuote: LocalizedText;
  experienceYears: number;
  rating: number;
  available: boolean;
  categories: ServiceCategory[];
  initials: LocalizedText;
  portraitVariant: PortraitVariant;
}

export type PromotionType = 'package' | 'offer' | 'event';

export interface PromotionEvent {
  id: string;
  type: PromotionType;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  priceSar?: number;
  originalPriceSar?: number;
  discountNote?: LocalizedText;
  eventDate?: LocalizedText;
  imageUrl: string;
  linkedServiceIds?: string[];
  rsvpCount: number;
  active: boolean;
}

export type BookingLocation = 'in_salon' | 'home_service';

export type BookingStatus =
  | 'confirmed'
  | 'preparing'
  | 'ready_or_en_route'
  | 'completed'
  | 'rescheduled';

export interface BookingItemSnapshot {
  id: string;
  kind: 'service' | 'product';
  name: LocalizedText;
  priceSar: number;
  durationMins: number;
  quantity: number;
}

export interface Booking {
  id: string;
  referenceCode: string;
  clientName: string;
  clientNameLocalized?: LocalizedText;
  clientPhone: string;
  clientEmail: string;
  language: Language;
  location: BookingLocation;
  madinahDistrictId?: string;
  madinahDistrictLocalized?: LocalizedText;
  addressNotes?: string;
  specialistId: string;
  specialistName: LocalizedText;
  date: string;
  timeSlotId: string;
  items: BookingItemSnapshot[];
  totalDurationMins: number;
  totalSar: number;
  homeServiceFeeSar: number;
  status: BookingStatus;
  statusHistory: Array<{
    status: BookingStatus;
    timestamp: string;
    note: LocalizedText;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface EventRsvp {
  id: string;
  promotionId: string;
  promotionTitle: LocalizedText;
  clientName: string;
  clientNameLocalized?: LocalizedText;
  clientPhone: string;
  clientEmail: string;
  guests: number;
  language: Language;
  createdAt: string;
}

export type ReviewSource = 'google' | 'verified_visit' | 'guest';

export interface ReviewItem {
  id: string;
  author: LocalizedText;
  serviceTag: LocalizedText;
  category: ServiceCategory;
  rating: number;
  dateLabel: LocalizedText;
  createdAt: string;
  quote: LocalizedText;
  source: ReviewSource;
  verifiedGoogle: boolean;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
}

export interface LookbookItem {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
  beforeNote: LocalizedText;
  afterNote: LocalizedText;
  specialistName: LocalizedText;
  durationLabel: LocalizedText;
  imageUrl: string;
}

export interface EmailNotificationPreview {
  id: string;
  mode: 'live' | 'simulation';
  to: string;
  subject: LocalizedText;
  trigger: 'booking_created' | 'status_updated' | 'event_rsvp';
  summary: LocalizedText;
  language: Language;
  referenceCode?: string;
  sentAt: string;
}

export interface ClientDirectoryEntry {
  email: string;
  name: string;
  nameLocalized?: LocalizedText;
  phone: string;
  visitsCount: number;
  totalSpentSar: number;
  lastVisitDate: string;
  favoriteService: LocalizedText;
  preferredLocation: BookingLocation;
}

export interface PublicCatalogState {
  services: SalonService[];
  products: HomeCareProduct[];
  specialists: Specialist[];
  promotions: PromotionEvent[];
  reviews: ReviewItem[];
  lookbook: LookbookItem[];
  salonWhatsApp: string;
  resendConfigured: boolean;
  adminPasscodeRequired: boolean;
}

export interface AdminOverviewResponse {
  bookings: Booking[];
  rsvps: EventRsvp[];
  emailLogs: EmailNotificationPreview[];
  clients: ClientDirectoryEntry[];
  metrics: {
    todayBookedClients: number;
    todayExpectedRevenueSar: number;
    inSalonCount: number;
    homeServiceCount: number;
    mostBookedService: LocalizedText;
    totalRsvps: number;
  };
}
