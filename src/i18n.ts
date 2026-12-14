import type { BookingStatus, Language, LocalizedText, PromotionType, ServiceCategory } from './types';

export const MADINAH_DISTRICTS: Array<{ id: string; en: string; ar: string }> = [
  { id: 'sultana', en: 'Al-Sultana', ar: 'حي سلطانة' },
  { id: 'aziziyah', en: 'Al-Aziziyah', ar: 'حي العزيزية' },
  { id: 'quba', en: 'Quba', ar: 'حي قباء' },
  { id: 'hijrah', en: 'Al-Hijrah', ar: 'حي الهجرة' },
  { id: 'king_fahd', en: 'King Fahd District', ar: 'حي الملك فهد' },
  { id: 'shuraybat', en: 'Shuraybat', ar: 'حي شريبات' },
  { id: 'ranuna', en: 'Ranuna', ar: 'حي رانوناء' },
  { id: 'khalidiyah', en: 'Al-Khalidiyah', ar: 'حي الخالدية' },
];

export const TIME_SLOTS: Array<{ id: string; en: string; ar: string }> = [
  { id: '10:00', en: '10:00 AM', ar: '١٠:٠٠ صباحاً' },
  { id: '11:30', en: '11:30 AM', ar: '١١:٣٠ صباحاً' },
  { id: '13:00', en: '1:00 PM', ar: '٠١:٠٠ ظهراً' },
  { id: '14:30', en: '2:30 PM', ar: '٠٢:٣٠ مساءً' },
  { id: '16:00', en: '4:00 PM', ar: '٠٤:٠٠ عصراً' },
  { id: '17:30', en: '5:30 PM', ar: '٠٥:٣٠ مساءً' },
  { id: '19:00', en: '7:00 PM', ar: '٠٧:٠٠ مساءً' },
  { id: '20:30', en: '8:30 PM', ar: '٠٨:٣٠ مساءً' },
];

export function formatTimeSlot(slotId: string, lang: Language): string {
  const found = TIME_SLOTS.find((s) => s.id === slotId);
  return found ? found[lang] : slotId;
}

export const SERVICE_IMAGE_GALLERY: Array<{ url: string; label: LocalizedText }> = [
  {
    url: '/src/assets/images/bridal_royal_package_1797174210625.jpg',
    label: { en: 'Royal Bridal Suite & Brushes', ar: 'جناح العروس ومستحضرات المكياج' },
  },
  {
    url: '/src/assets/images/keratin_silk_therapy_1797176253503.jpg',
    label: { en: 'Silk Keratin Glossy Hair', ar: 'علاج الكيراتين ولمعان الشعر' },
  },
  {
    url: '/src/assets/images/hair_silk_balayage_1797174211427.jpg',
    label: { en: 'Dimensional Caramel Balayage', ar: 'صبغة الباليـاج الكراميل' },
  },
  {
    url: '/src/assets/images/hollywood_waves_blowout_1797176255599.jpg',
    label: { en: 'Hollywood Blowout Waves', ar: 'تمويج هوليوود الفاخر' },
  },
  {
    url: '/src/assets/images/moroccan_hammam_spa_1797174210200.jpg',
    label: { en: 'Candlelit Moroccan Hammam', ar: 'الحمام المغربي بالشموع' },
  },
  {
    url: '/src/assets/images/nail_art_champagne_1797174212567.jpg',
    label: { en: 'Champagne Gel Nail Artistry', ar: 'فن الأظافر اللؤلؤي بالجل' },
  },
  {
    url: '/src/assets/images/rose_spa_pedicure_1797176255252.jpg',
    label: { en: 'Rose-Petal Spa Pedicure', ar: 'بديكير السبا ببتلات الورد' },
  },
  {
    url: '/src/assets/images/gold_hydraglow_facial_1797176257719.jpg',
    label: { en: '24K Gold Hydra-Glow Facial', ar: 'جلسة الذهب ونضارة الوجه' },
  },
  {
    url: '/src/assets/images/vip_home_vanity_kit_1797176259986.jpg',
    label: { en: 'Private At-Home Vanity Trunk', ar: 'حقيبة التجميل المنزلية المضيئة' },
  },
  {
    url: '/src/assets/images/home_care_beauty_ritual_1797174213408.jpg',
    label: { en: 'Botanical Home-Care Elixirs', ar: 'منتجات العناية المنزلية' },
  },
];

export const CATEGORY_LABELS: Record<ServiceCategory | 'all' | 'products', LocalizedText> = {
  all: { en: 'All Rituals', ar: 'جميع الخدمات' },
  bridal_makeup: { en: 'Bridal & Makeup', ar: 'العرائس والمكياج' },
  hair: { en: 'Hair & Color', ar: 'الشعر والصبغات' },
  hammam_spa: { en: 'Moroccan Hammam', ar: 'الحمام المغربي' },
  nails: { en: 'Nails & Pedicure', ar: 'الأظافر والبديكير' },
  skincare: { en: 'Facials & Skin', ar: 'العناية بالبشرة' },
  home_service: { en: 'At-Home Service', ar: 'الخدمة المنزلية' },
  products: { en: 'Home-Care Boutique', ar: 'منتجات العناية' },
};

export const PROMO_TYPE_LABELS: Record<PromotionType, LocalizedText> = {
  package: { en: 'Bridal Package', ar: 'باقة عرائس' },
  offer: { en: 'Seasonal Offer', ar: 'عرض موسمي' },
  event: { en: 'Atelier Event', ar: 'أمسية خاصة' },
};

export function formatSar(amount: number, lang: Language): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-US').format(amount);
  return lang === 'ar' ? `${formatted} ر.س` : `${formatted} SAR`;
}

export function formatNumber(num: number, lang: Language): string {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA' : 'en-US').format(num);
}

export function formatDuration(mins: number, lang: Language): string {
  if (mins <= 0) return lang === 'ar' ? 'منتج منزلي' : 'Take-home elixir';
  if (mins >= 60 && mins % 60 === 0) {
    const hrs = mins / 60;
    if (lang === 'ar') {
      if (hrs === 1) return 'ساعة واحدة';
      if (hrs === 2) return 'ساعتان';
      return `${formatNumber(hrs, 'ar')} ساعات`;
    }
    return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  }
  return lang === 'ar' ? `${formatNumber(mins, 'ar')} دقيقة` : `${mins} mins`;
}

export function getStatusLabel(
  status: BookingStatus,
  location: 'in_salon' | 'home_service',
  lang: Language
): string {
  if (lang === 'ar') {
    switch (status) {
      case 'confirmed':
        return 'تم تأكيد الحجز';
      case 'preparing':
        return 'تم تعيين الخبيرة وتجهيز الجناح';
      case 'ready_or_en_route':
        return location === 'home_service' ? 'خبيرة التجميل في طريقها إليكِ' : 'جناحكِ الخاص جاهز لاستقبالكِ';
      case 'completed':
        return 'اكتملت الخدمة بنجاح';
      case 'rescheduled':
        return 'تمت إعادة جدولة الموعد';
    }
  }
  switch (status) {
    case 'confirmed':
      return 'Booking Confirmed';
    case 'preparing':
      return 'Suite Prepared & Specialist Assigned';
    case 'ready_or_en_route':
      return location === 'home_service' ? 'Beautician En Route' : 'Private Suite Ready for You';
    case 'completed':
      return 'Service Completed';
    case 'rescheduled':
      return 'Appointment Rescheduled';
  }
}

export const UI_COPY = {
  brandName: { en: 'Layan Beauty Lounge', ar: 'صالون ليان للتجميل' },
  pageTitle: {
    en: 'Layan Beauty Lounge — Private Luxury Salon & Spa in Madinah',
    ar: 'صالون ليان للتجميل — ملاذ نسائي فاخر في المدينة المنورة',
  },
  nav: {
    services: { en: 'Rituals', ar: 'الخدمات' },
    packages: { en: 'Curations', ar: 'العروض' },
    specialists: { en: 'Artists', ar: 'الخبيرات' },
    track: { en: 'Track', ar: 'تتبّع الحجز' },
    adminDemo: { en: 'Admin Panel', ar: 'لوحة المالكة' },
    bookNow: { en: 'Book Now', ar: 'احجزي الآن' },
  },
  announcement: {
    text: {
      en: 'Private Suites & Home Service · Madinah',
      ar: 'أجنحة خاصة وخدمة منزلية · المدينة المنورة',
    },
    cta: {
      en: 'Book',
      ar: 'احجزي',
    },
  },
  hero: {
    editionKicker: {
      en: 'Private Women-Only Sanctuary · Al-Sultana, Madinah',
      ar: 'ملاذ نسائي خاص بالكامل · حي سلطانة، المدينة المنورة',
    },
    glassBadgeTop: {
      en: '100% Women-Only · Madinah',
      ar: 'نسائي ١٠٠٪ · المدينة',
    },
    glassBadgeRating: {
      en: '4.9 ★ (280+ Reviews)',
      ar: '٤.٩ ★ (+٢٨٠ تقييم)',
    },
    headlineLine1: {
      en: 'Quiet Couture for',
      ar: 'فخامة هادئة للجمال',
    },
    headlineItalic: {
      en: 'Bridal Artistry, Silk Hair',
      ar: 'تجهيز العرائس وحرير الشعر',
    },
    headlineLine3: {
      en: '& Moroccan Hammam.',
      ar: 'والحمام المغربي الأصيل.',
    },
    subheadline: {
      en: 'An architectural sanctuary crafted exclusively for women in Madinah—reserve closed private suites, select your master artist, or invite our illuminated beauty trunk directly to your residence.',
      ar: 'ملاذ نسائي راقٍ صُمّم خصيصاً للمرأة في المدينة المنورة — احجزي أجنحتنا الخاصة المغلقة، اختاري خبيرتكِ المفضلة، أو اطلبي خدمتنا المنزلية الفاخرة حتى باب منزلكِ.',
    },
    primaryCta: { en: 'Reserve Your Sanctuary', ar: 'احجزي موعدكِ الآن' },
    secondaryCta: { en: 'Explore the Menu', ar: 'استعرضي قائمة الخدمات' },
  },
  highlights: [
    {
      title: { en: '100% Female Atelier', ar: 'طاقم نسائي بالكامل' },
      detail: { en: 'Closed private suites with zero photography', ar: 'أجنحة مغلقة وخصوصية تامة' },
    },
    {
      title: { en: 'Madinah Home Dispatch', ar: 'الخدمة المنزلية الفاخرة' },
      detail: { en: 'Illuminated studio trunk across all districts', ar: 'حقيبة التجميل المضيئة لجميع أحياء المدينة' },
    },
    {
      title: { en: 'Live Appointment Tracker', ar: 'تتبّع مباشر لحالة الموعد' },
      detail: { en: 'Real-time suite readiness & arrival alerts', ar: 'إشعارات فورية لجاهزية الجناح ووصول الخبيرة' },
    },
    {
      title: { en: 'Pure Moroccan & Taif Botanicals', ar: 'مستحضرات مغربية وورد الطائف' },
      detail: { en: 'Cold-pressed argan, rose otto & 24K gold', ar: 'زيت الأرغان النقي وورد الطائف والذهب عيار ٢٤' },
    },
  ],
  menuSection: {
    kicker: { en: 'The Signature Menu', ar: 'قائمة الخدمات الحصرية' },
    title: { en: 'Curated Beauty Rituals & Home-Care Elixirs', ar: 'طقوس الجمال الفاخرة ومنتجات العناية' },
    subtitle: {
      en: 'Each ritual is performed in complete privacy. Combine hair, bridal, nail, and spa sessions into your Beauty Bag for one seamless reservation.',
      ar: 'كل جلسة تُقدّم بخصوصية تامة. يمكنكِ جمع خدمات الشعر والأظافر والسبا في حقيبة جمالكِ لحجز واحد متكامل.',
    },
    addToBag: { en: 'Add to Beauty Bag', ar: 'أضيفي لحقيبة جمالكِ' },
    inBag: { en: 'In Your Beauty Bag', ar: 'في حقيبة جمالكِ' },
    homeEligible: { en: 'In-Salon & At-Home', ar: 'في الصالون والمنزل' },
    salonOnly: { en: 'Private Salon Suite', ar: 'جناح خاص بالصالون' },
  },
  offersSection: {
    kicker: { en: 'Seasonal Curations & Atelier Evenings', ar: 'الباقات الموسمية والأمسيات الخاصة' },
    title: { en: 'Bridal Packages, Glow Bundles & Private Gatherings', ar: 'باقات العروس وعروض الإشراقة وفعاليات الصالون' },
    bookPackage: { en: 'Book This Package', ar: 'احجزي هذه الباقة' },
    rsvpEvent: { en: 'Reserve Your Seat', ar: 'احجزي مقعدكِ الآن' },
    claimOffer: { en: 'Claim Offer', ar: 'احجزي العرض' },
    guestsReserved: { en: 'guests reserved', ar: 'ضيفة مسجّلة' },
  },
  specialistsSection: {
    kicker: { en: 'Master Female Artists', ar: 'نخبة خبيرات ليان' },
    title: { en: 'Meet the Specialists Behind Every Ritual', ar: 'تعرّفي على خبيرات الجمال في المدينة المنورة' },
    availableNow: { en: 'Available for Booking', ar: 'متاحة للحجز' },
    offDuty: { en: 'Currently Off Duty', ar: 'غير متاحة اليوم' },
    yearsExperience: { en: 'years experience', ar: 'سنوات خبرة' },
    bookWithArtist: { en: 'Reserve With Artist', ar: 'احجزي مع الخبيرة' },
  },
  lookbookSection: {
    kicker: { en: 'Editorial Transformations & Verified Reviews', ar: 'تحولات حقيقية وتقييمات موثّقة' },
    title: { en: 'Cherished by Discerning Women Across Madinah', ar: 'تجارب حقيقية تفتخر بها ضيفات المدينة المنورة' },
  },
  trackerLookup: {
    kicker: { en: 'Live Sanctuary & Home-Service Status', ar: 'تتبّع مباشر لحالة الجناح والوصول' },
    title: { en: 'Track your suite readiness or artist arrival in real time.', ar: 'تتبّعي جاهزية جناحكِ أو وصول خبيرتكِ لحظة بلحظة.' },
    placeholder: { en: 'Enter booking code (e.g. LYN-2401)', ar: 'أدخلي رقم المرجع (مثال: LYN-2401)' },
    button: { en: 'Track Live', ar: 'تتبّع الآن' },
    trySample: { en: 'Try live preview bookings:', ar: 'جرّبي أرقام الحجز التجريبية:' },
    notFound: { en: 'Booking reference not found. Please check your code.', ar: 'لم يتم العثور على رقم الحجز، يرجى التأكد والمحاولة مرة أخرى.' },
  },
  footer: {
    address: {
      en: 'Al-Sultana District, Prince Mohammed Bin Abdulaziz Road, Madinah, Saudi Arabia',
      ar: 'حي سلطانة، طريق الأمير محمد بن عبدالعزيز، المدينة المنورة، المملكة العربية السعودية',
    },
    hours: {
      en: 'Daily 10:00 AM – 10:30 PM · Fridays 1:30 PM – 11:00 PM',
      ar: 'يومياً ١٠:٠٠ صباحاً – ١٠:٣٠ مساءً · الجمعة ١:٣٠ ظهراً – ١١:٠٠ مساءً',
    },
    privacy: {
      en: '100% Private Women-Only Sanctuary · Strict No-Photography Policy',
      ar: 'ملاذ نسائي خاص ١٠٠٪ · سياسة خصوصية صارمة ومنع تام للتصوير',
    },
    copyright: {
      en: '© Layan Beauty Lounge Madinah — Private Interactive Preview',
      ar: '© صالون ليان للتجميل بالمدينة المنورة — نموذج عرض تفاعلي',
    },
  },
} as const;
