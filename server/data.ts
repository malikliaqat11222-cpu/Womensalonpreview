import type {
  Booking,
  EmailNotificationPreview,
  EventRsvp,
  HomeCareProduct,
  LookbookItem,
  PromotionEvent,
  ReviewItem,
  SalonService,
  Specialist,
} from '../src/types.ts';

export const STORE_SCHEMA_VERSION = 3;

export const DEFAULT_SALON_WHATSAPP = '966550004810';

export interface SalonStoreData {
  schemaVersion: number;
  salonWhatsApp: string;
  services: SalonService[];
  products: HomeCareProduct[];
  specialists: Specialist[];
  promotions: PromotionEvent[];
  reviews: ReviewItem[];
  lookbook: LookbookItem[];
  bookings: Booking[];
  rsvps: EventRsvp[];
  emailLogs: EmailNotificationPreview[];
}

export const IMAGES = {
  heroSanctuary: '/src/assets/images/hero_salon_sanctuary_1797174208892.jpg',
  heroVogue: '/src/assets/images/hero_vogue_editorial_1797176258742.jpg',
  bridalRoyal: '/src/assets/images/bridal_royal_package_1797174210625.jpg',
  keratinSilk: '/src/assets/images/keratin_silk_therapy_1797176253503.jpg',
  balayageWaves: '/src/assets/images/hair_silk_balayage_1797174211427.jpg',
  hollywoodBlowout: '/src/assets/images/hollywood_waves_blowout_1797176255599.jpg',
  moroccanHammam: '/src/assets/images/moroccan_hammam_spa_1797174210200.jpg',
  gelNailArt: '/src/assets/images/nail_art_champagne_1797174212567.jpg',
  rosePedicure: '/src/assets/images/rose_spa_pedicure_1797176255252.jpg',
  goldFacial: '/src/assets/images/gold_hydraglow_facial_1797176257719.jpg',
  vipHomeKit: '/src/assets/images/vip_home_vanity_kit_1797176259986.jpg',
  homeCareBoutique: '/src/assets/images/home_care_beauty_ritual_1797174213408.jpg',
  hairBeforeStudy: '/src/assets/images/hair_before_study_1797178958257.jpg',
  nailsBeforeStudy: '/src/assets/images/nails_before_study_1797178955571.jpg',
} as const;

export const HOME_SERVICE_FEE_SAR = 150;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialStore(): SalonStoreData {
  const today = getTodayIsoDate();
  const nowIso = new Date().toISOString();

  // 9 Signature Salon Services — EVERY single service has its own 100% unique dedicated photograph
  const services: SalonService[] = [
    {
      id: 'srv-bridal-couture',
      category: 'bridal_makeup',
      name: {
        en: 'Royal Bridal Makeup & Hair Styling',
        ar: 'مكياج وتسريحة العروس الملكية',
      },
      description: {
        en: 'An intimate bridal sanctuary ritual with glass-skin preparation, waterproof haute-couture makeup artistry, bespoke hairstyling, veil placement, and luxury touch-up kit.',
        ar: 'تجربة جناح العروس الخاص وتشمل تهيئة البشرة الزجاجية، مكياج فاخر ثابت، تسريحة مصممة خصيصاً، تثبيت الطرحة، وحقيبة رتوش فاخرة.',
      },
      durationMins: 210,
      priceSar: 2450,
      isSpecialOffer: true,
      offerLabel: { en: 'Private Bridal Suite', ar: 'شامل الجناح الخاص' },
      isHomeEligible: true,
      imageUrl: IMAGES.bridalRoyal,
    },
    {
      id: 'srv-keratin-silk',
      category: 'hair',
      name: {
        en: 'Silk Keratin & Protein Hair Therapy',
        ar: 'علاج الكيراتين الحريري وبروتين الشعر',
      },
      description: {
        en: 'Formaldehyde-free botanical amino-protein infusion enriched with Atlas argan oil for luminous mirror shine and humidity control lasting up to four months.',
        ar: 'ترميم نباتي فاخر خالٍ من الفورمالين ومغذٍ بزيت الأرغان الأطلسي للمعان مرآوي وانسيابية ناعمة تدوم حتى أربعة أشهر.',
      },
      durationMins: 150,
      priceSar: 680,
      isSpecialOffer: true,
      offerLabel: { en: 'Most Requested', ar: 'الأكثر طلباً' },
      isHomeEligible: false,
      imageUrl: IMAGES.keratinSilk,
    },
    {
      id: 'srv-caramel-balayage',
      category: 'hair',
      name: {
        en: 'Dimensional Balayage & Gloss Coloring',
        ar: 'صبغة الباليـاج المتدرج واللمعان الحريري',
      },
      description: {
        en: 'Hand-painted espresso and sunlit caramel ribbons paired with bond-building protection, custom pearl gloss toning, and signature silk finish.',
        ar: 'تفتيح يدوي متناغم بدرجات الإسبريسو والكراميل مع علاج حماية الروابط وتونر لؤلؤي مخصص لإشراقة طبيعية فاخرة.',
      },
      durationMins: 180,
      priceSar: 850,
      isSpecialOffer: false,
      isHomeEligible: false,
      imageUrl: IMAGES.balayageWaves,
    },
    {
      id: 'srv-hollywood-waves',
      category: 'hair',
      name: {
        en: 'Signature Blowout & Hollywood Waves',
        ar: 'سشوار ليان الفاخر وتمويج هوليوود',
      },
      description: {
        en: 'Calming botanical scalp wash with thermal silk veil followed by sculpted red-carpet Hollywood waves or sleek glass-hair blowout.',
        ar: 'غسيل مريح لفروة الرأس مع واقي حريري للحرارة متبوعاً بتمويج هوليوود الكثيف أو سشوار انسيابي ناعم للمناسبات.',
      },
      durationMins: 60,
      priceSar: 210,
      isSpecialOffer: false,
      isHomeEligible: true,
      imageUrl: IMAGES.hollywoodBlowout,
    },
    {
      id: 'srv-royal-hammam',
      category: 'hammam_spa',
      name: {
        en: 'Authentic Moroccan Hammam & Black Soap Ritual',
        ar: 'الحمام المغربي الأصيل وطقوس الصابون البلدي',
      },
      description: {
        en: 'Heated travertine steam suite with eucalyptus mist, authentic olive beldi black soap exfoliation, Atlas rhassoul clay mask, Taif rosewater rinse, and argan oil massage.',
        ar: 'جناح بخار رخامي دافئ بالكافور وتقشير بالصابون المغربي البلدي وماسك الطين الأطلسي مع ماء الورد الطائفي وتدليك الأرغان.',
      },
      durationMins: 90,
      priceSar: 440,
      isSpecialOffer: true,
      offerLabel: { en: 'Signature Sanctuary Ritual', ar: 'طقوس ليان المميزة' },
      isHomeEligible: false,
      imageUrl: IMAGES.moroccanHammam,
    },
    {
      id: 'srv-gel-nail-art',
      category: 'nails',
      name: {
        en: 'Gel Extension & French Nail Artistry',
        ar: 'تطويل الأظافر بالجل وفن الفرنش اللؤلؤي',
      },
      description: {
        en: 'Precision Russian dry cuticle refinement, featherlight sculpted gel extensions, and minimalist champagne pearl or sheer French finish.',
        ar: 'تنظيف روسي دقيق للجلد المحيط وتطويل خفيف متقن بالجل مع طلاء شامبانيا لؤلؤي أو فرنش كلاسيكي راقٍ.',
      },
      durationMins: 75,
      priceSar: 260,
      isSpecialOffer: false,
      isHomeEligible: true,
      imageUrl: IMAGES.gelNailArt,
    },
    {
      id: 'srv-rose-pedicure',
      category: 'nails',
      name: {
        en: 'Luxury Spa Pedicure & Rose Scrub',
        ar: 'بديكير السبا الملكي ومقشر الورد الطائفي',
      },
      description: {
        en: 'Warm marble basin soak with floating Taif rose petals, Himalayan pink mineral exfoliation, warm paraffin silk wrap, and soothing foot massage.',
        ar: 'نقع دافئ ببتلات الورد الطائفي في حوض الرخام مع مقشر الأملاح الوردية وعلاج البرافين الحريري وتدليك مريح للقدمين.',
      },
      durationMins: 70,
      priceSar: 240,
      isSpecialOffer: false,
      isHomeEligible: true,
      imageUrl: IMAGES.rosePedicure,
    },
    {
      id: 'srv-gold-facial',
      category: 'skincare',
      name: {
        en: '24K Gold & Hydra-Glow Facial',
        ar: 'جلسة الذهب عيار ٢٤ ونضارة الهايدرا جلو',
      },
      description: {
        en: 'Ultrasonic deep pore purification, hyaluronic glass-skin infusion, 24K golden serum sculpting with jade lymphatic drainage, and calming light therapy.',
        ar: 'تنظيف عميق للمسام وتغذية بالهيالورونيك مع سيروم الذهب عيار ٢٤ وتدليك لمفاوي بحجر اليشم لنضارة فورية.',
      },
      durationMins: 90,
      priceSar: 580,
      isSpecialOffer: true,
      offerLabel: { en: 'Pre-Event Radiance', ar: 'إشراقة قبل المناسبات' },
      isHomeEligible: false,
      imageUrl: IMAGES.goldFacial,
    },
    {
      id: 'srv-vip-home-bridal',
      category: 'home_service',
      name: {
        en: 'Private At-Home Bridal & Event Service',
        ar: 'الخدمة المنزلية الخاصة للعرائس والمناسبات',
      },
      description: {
        en: 'Two senior female artists arrive at your Madinah residence with our bespoke illuminated ivory vanity trunk, studio lighting, and sterilized couture tools.',
        ar: 'تصل خبيرتان مختصتان إلى منزلكِ في المدينة المنورة بحقيبة التجميل المضيئة الفاخرة وأدوات معقمة بالكامل لتجربة صالون متكاملة.',
      },
      durationMins: 150,
      priceSar: 980,
      isSpecialOffer: true,
      offerLabel: { en: 'Madinah Private Dispatch', ar: 'خدمة منزلية فاخرة بالمدينة' },
      isHomeEligible: true,
      imageUrl: IMAGES.vipHomeKit,
    },
  ];

  const products: HomeCareProduct[] = [
    {
      id: 'prd-argan-elixir',
      name: {
        en: 'Botanical Argan & Silk Hair Elixir',
        ar: 'إكسير الأرغان النباتي وحرير الشعر',
      },
      subtitle: {
        en: 'Cold-pressed Atlas argan and vitamin serum for effortless mirror sheen',
        ar: 'سيروم خفيف بزيوت الأرغان المعصور على البارد للمعان حريري فوري',
      },
      size: { en: '100 ml', ar: '١٠٠ مل' },
      priceSar: 165,
      imageUrl: IMAGES.homeCareBoutique,
      inStock: true,
    },
    {
      id: 'prd-taif-rose-oil',
      name: {
        en: 'Taif Rose Radiance Facial Oil',
        ar: 'زيت الورد الطائفي لإشراقة الوجه',
      },
      subtitle: {
        en: 'Overnight botanical glow concentrate with pure rose otto and squalane',
        ar: 'زيت ليلي مغذٍ بخلاصة الورد الطائفي والسكوالين لنضارة مخملية',
      },
      size: { en: '30 ml', ar: '٣٠ مل' },
      priceSar: 210,
      imageUrl: IMAGES.goldFacial,
      inStock: true,
    },
    {
      id: 'prd-hammam-balm',
      name: {
        en: 'Royal Moroccan Black Soap & Kessa Set',
        ar: 'طقم الصابون المغربي الملكي وليفة الكيسة',
      },
      subtitle: {
        en: 'Eucalyptus-infused olive beldi paste paired with artisan exfoliating glove',
        ar: 'صابون زيتون بلدي بالكافور مع ليفة مغربية أصلية لطقوس المنزل',
      },
      size: { en: '250 g Set', ar: 'طقم ٢٥٠ جم' },
      priceSar: 145,
      imageUrl: IMAGES.moroccanHammam,
      inStock: true,
    },
  ];

  // 4 Dedicated Female Specialists: Reem, Nora, Sara, Lujain
  const specialists: Specialist[] = [
    {
      id: 'spc-reem',
      name: { en: 'Reem Al-Harbi', ar: 'ريم الحربي' },
      role: { en: 'Creative Hair & Color Director', ar: 'المديرة الإبداعية للشعر والصبغات' },
      specialty: { en: 'Dimensional Balayage, Silk Keratin & Hollywood Waves', ar: 'الباليـاج المتدرج، الكيراتين الحريري وتمويج هوليوود' },
      signatureQuote: {
        en: 'Healthy mirror shine is the quietest form of luxury.',
        ar: 'لمعان الشعر الصحي هو أرقى تعبير عن الفخامة الهادئة.',
      },
      experienceYears: 9,
      rating: 4.9,
      available: true,
      categories: ['hair', 'home_service'],
      initials: { en: 'RH', ar: 'ر ح' },
      portraitVariant: 'reem',
    },
    {
      id: 'spc-nora',
      name: { en: 'Nora Al-Otaibi', ar: 'نورة العتيبي' },
      role: { en: 'Lead Bridal Couture Artist', ar: 'كبيرة خبيرات مكياج العرائس' },
      specialty: { en: 'Royal Bridal Soft-Glam & Red-Carpet Artistry', ar: 'مكياج العرائس الملكي والإطلالات المخملية الناعمة' },
      signatureQuote: {
        en: 'Every bride deserves timeless radiance that feels effortlessly hers.',
        ar: 'كل عروس تستحق إشراقة خالدة تعبّر عن جمالها الطبيعي بكل رقي.',
      },
      experienceYears: 8,
      rating: 5.0,
      available: true,
      categories: ['bridal_makeup', 'home_service'],
      initials: { en: 'NO', ar: 'ن ع' },
      portraitVariant: 'nora',
    },
    {
      id: 'spc-sara',
      name: { en: 'Sara Al-Ghamdi', ar: 'سارة الغامدي' },
      role: { en: 'Master Hammam & Spa Therapist', ar: 'خبيرة الحمام المغربي وطقوس السبا' },
      specialty: { en: 'Authentic Moroccan Hammam & Rose Spa Rituals', ar: 'الحمام المغربي الأصيل وطقوس الورد الطائفي' },
      signatureQuote: {
        en: 'True restoration begins with warmth, stillness, and pure botanicals.',
        ar: 'الاسترخاء الحقيقي يبدأ بالدفء والهدوء والمستخلصات النباتية النقية.',
      },
      experienceYears: 7,
      rating: 4.9,
      available: true,
      categories: ['hammam_spa', 'nails'],
      initials: { en: 'SG', ar: 'س غ' },
      portraitVariant: 'sara',
    },
    {
      id: 'spc-lujain',
      name: { en: 'Lujain Al-Juhani', ar: 'لجين الجهني' },
      role: { en: 'Senior Esthetician & Nail Artisan', ar: 'أخصائية البشرة وفن الأظافر الروسية' },
      specialty: { en: '24K Gold Hydra-Glow Facials & Pearl Nail Couture', ar: 'جلسات الذهب للوجه والأظافر اللؤلؤية الروسية' },
      signatureQuote: {
        en: 'Luminous skin and sculpted nails complete every couture silhouette.',
        ar: 'نضارة البشرة وأناقة الأظافر هما اللمسة الأخيرة لكل إطلالة فاخرة.',
      },
      experienceYears: 8,
      rating: 4.9,
      available: true,
      categories: ['skincare', 'nails', 'home_service'],
      initials: { en: 'LJ', ar: 'ل ج' },
      portraitVariant: 'lujain',
    },
  ];

  const promotions: PromotionEvent[] = [
    {
      id: 'prm-bridal-royal',
      type: 'package',
      title: {
        en: 'Bridal Royal Sanctuary Package',
        ar: 'باقة العروس الملكية في الجناح الخاص',
      },
      subtitle: {
        en: 'Two-Day Private Suite Bridal Preparation',
        ar: 'تجهيز عروس متكامل على يومين بخصوصية تامة',
      },
      description: {
        en: 'Includes Authentic Moroccan Hammam, 24K Gold Hydra-Glow Facial, Pearl Gel Mani-Pedi, and full wedding-day Royal Bridal Makeup & Hairstyling in our closed Madinah suite.',
        ar: 'تشمل الحمام المغربي الأصيل، جلسة الذهب للبشرة، مناكير وبديكير جل لؤلؤي، ومكياج وتسريحة العروس يوم الزفاف في جناح مغلق بالمدينة.',
      },
      priceSar: 2950,
      originalPriceSar: 3730,
      discountNote: { en: 'Save 780 SAR', ar: 'وفّري ٧٨٠ ر.س' },
      imageUrl: IMAGES.bridalRoyal,
      linkedServiceIds: ['srv-bridal-couture', 'srv-royal-hammam'],
      rsvpCount: 16,
      active: true,
    },
    {
      id: 'prm-eid-glow',
      type: 'offer',
      title: {
        en: 'Eid & Weekend Radiance Bundle',
        ar: 'باقة إشراقة العيد وعطلة الأسبوع',
      },
      subtitle: {
        en: 'Hollywood Blowout · Pearl Gel Nails · Rose Spa Pedicure',
        ar: 'تمويج هوليوود · أظافر جل لؤلؤية · بديكير الورد الملكي',
      },
      description: {
        en: 'Our signature celebration trio curated for family gatherings in Madinah—complete radiance in one tranquil visit with Saudi coffee and Taif rose hospitality.',
        ar: 'الباقة المفضلة لمناسبات العائلة والجمعات في المدينة — إطلالة متكاملة خلال زيارة هادئة مع ضيافة القهوة السعودية وورد الطائف.',
      },
      priceSar: 590,
      originalPriceSar: 710,
      discountNote: { en: 'Seasonal Privilege', ar: 'عرض موسمي خاص' },
      imageUrl: IMAGES.rosePedicure,
      linkedServiceIds: ['srv-hollywood-waves', 'srv-gel-nail-art', 'srv-rose-pedicure'],
      rsvpCount: 31,
      active: true,
    },
    {
      id: 'prm-skincare-masterclass',
      type: 'event',
      title: {
        en: 'Glass-Skin & Bridal Prep Atelier Evening',
        ar: 'أمسية أسرار البشرة الزجاجية وتجهيز العروس',
      },
      subtitle: {
        en: 'Private Women-Only Evening · Al-Sultana Sanctuary',
        ar: 'لقاء نسائي خاص · فرع سلطانة بالمدينة المنورة',
      },
      description: {
        en: 'Join Senior Esthetician Lujain Al-Juhani for a live 24K botanical glow demonstration, personalized skin consultation, silk gift bag, and twenty percent privilege card.',
        ar: 'انضمي لأخصائية البشرة لجين الجهني في جلسة عملية لروتين نضارة الذهب، استشارة بشرة شخصية، هدية حريرية، وبطاقة خصم عشرين بالمئة.',
      },
      priceSar: 120,
      eventDate: {
        en: 'Thursday · 7:30 PM — Limited to 18 Guests',
        ar: 'الخميس · ٧:٣٠ مساءً — المقاعد محدودة لثماني عشرة ضيفة',
      },
      imageUrl: IMAGES.goldFacial,
      rsvpCount: 14,
      active: true,
    },
  ];

  const reviews: ReviewItem[] = [
    {
      id: 'rev-1',
      author: { en: 'Maha Al-Ahmadi', ar: 'مها الأحمدي' },
      serviceTag: { en: 'Royal Bridal Sanctuary Package', ar: 'باقة العروس الملكية' },
      category: 'bridal_makeup',
      rating: 5,
      dateLabel: { en: '2 weeks ago', ar: 'قبل أسبوعين' },
      createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      quote: {
        en: 'From the serene privacy of the bridal suite to Nora’s luminous soft-glam artistry that stayed flawless all evening, Layan feels like a five-star Parisian atelier in Madinah.',
        ar: 'من الهدوء والخصوصية التامة في جناح العروس إلى مكياج نورة الناعم الذي بقي ثابتاً طوال السهرة، ليان فعلاً بمستوى أرقى صالونات العالم في المدينة.',
      },
    },
    {
      id: 'rev-2',
      author: { en: 'Reema Al-Qahtani', ar: 'ريما القحطاني' },
      serviceTag: { en: 'Silk Keratin & Protein Hair Therapy', ar: 'علاج الكيراتين الحريري وبروتين الشعر' },
      category: 'hair',
      rating: 5,
      dateLabel: { en: '1 week ago', ar: 'قبل أسبوع' },
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      beforePhotoUrl: IMAGES.hairBeforeStudy,
      afterPhotoUrl: IMAGES.keratinSilk,
      quote: {
        en: 'My hair went from frizzy and matte to liquid silk in a single session with Reem. Zero harsh odor, total privacy in our closed suite, and the shine is still effortless weeks later.',
        ar: 'تحوّل شعري من جاف وباهت إلى لمعان حريري فائق في جلسة واحدة مع الخبيرة ريم. بدون أي رائحة مزعجة، وخصوصية كاملة في الجناح المغلق.',
      },
    },
    {
      id: 'rev-3',
      author: { en: 'Shatha Al-Harbi', ar: 'شذى الحربي' },
      serviceTag: { en: 'Authentic Moroccan Hammam', ar: 'الحمام المغربي الأصيل' },
      category: 'hammam_spa',
      rating: 5,
      dateLabel: { en: '3 weeks ago', ar: 'قبل ثلاثة أسابيع' },
      createdAt: new Date(Date.now() - 21 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      quote: {
        en: 'Immaculate heated travertine marble suite, authentic Moroccan black soap, and Sara was extraordinarily gentle. Booking online with live suite-ready alerts was effortless.',
        ar: 'جناح رخامي دافئ ونظافة فائقة وصابون مغربي أصلي، والأخصائية سارة قمة في الرقي. الحجز أونلاين وإشعارات جاهزية الجناح كانت رائعة جداً.',
      },
    },
    {
      id: 'rev-4',
      author: { en: 'Hadeel Al-Sulaiman', ar: 'هديل السليمان' },
      serviceTag: { en: 'Gel Extension & French Nail Artistry', ar: 'تطويل الأظافر بالجل وفن الفرنش اللؤلؤي' },
      category: 'nails',
      rating: 4,
      dateLabel: { en: '1 month ago', ar: 'قبل شهر' },
      createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      beforePhotoUrl: IMAGES.nailsBeforeStudy,
      afterPhotoUrl: IMAGES.gelNailArt,
      quote: {
        en: 'Lujain’s Russian cuticle work and glazed champagne pearl extensions are the cleanest I have ever had in Madinah. Weekend slots book up quickly, so reserve a few days ahead.',
        ar: 'تنظيف لجين الروسي وتطويل الأظافر اللؤلؤي هو الأجمل والأدق في المدينة. المواعيد في نهاية الأسبوع تمتلئ بسرعة فأنصح بالحجز مسبقاً.',
      },
    },
    {
      id: 'rev-5',
      author: { en: 'Danah Al-Mutairi', ar: 'دانة المطيري' },
      serviceTag: { en: 'Private At-Home Service · Al-Aziziyah', ar: 'الخدمة المنزلية الخاصة · العزيزية' },
      category: 'home_service',
      rating: 5,
      dateLabel: { en: '2 weeks ago', ar: 'قبل أسبوعين' },
      createdAt: new Date(Date.now() - 16 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      quote: {
        en: 'Reserved the private home service for my sister’s engagement. Watching the live tracker as the artists prepared and arrived on time with their illuminated trunk was unforgettable.',
        ar: 'حجزت الخدمة المنزلية لملكة أختي، متابعة حالة تجهيز الخبيرات ووصولهن بالموعد بالضبط بحقيبة التجميل المضيئة كانت تجربة لا تُنسى.',
      },
    },
    {
      id: 'rev-6',
      author: { en: 'Waad Al-Zahrani', ar: 'وعد الزهراني' },
      serviceTag: { en: '24K Gold & Hydra-Glow Facial', ar: 'جلسة الذهب عيار ٢٤ ونضارة الهايدرا جلو' },
      category: 'skincare',
      rating: 5,
      dateLabel: { en: '5 days ago', ar: 'قبل خمسة أيام' },
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      source: 'google',
      verifiedGoogle: true,
      quote: {
        en: 'Walked out with true glass-skin radiance before our family wedding. The lymphatic jade sculpting and Taif rose compresses felt deeply restorative.',
        ar: 'خرجت بإشراقة بشرة زجاجية رائعة قبل زفاف العائلة. التدليك اللمفاوي بحجر اليشم وكمادات الورد الطائفي كانت مريحة للغاية.',
      },
    },
  ];

  const lookbook: LookbookItem[] = [
    {
      id: 'lb-1',
      title: { en: 'Dimensional Caramel Balayage & Silk Gloss', ar: 'باليـاج كراميل متدرج ولمعان حريري' },
      category: { en: 'Hair Couture', ar: 'تصفيف وصبغ الشعر' },
      beforeNote: { en: 'Before: Dry, uneven lengths lacking depth', ar: 'قبل: أطراف جافة ولون غير متجانس' },
      afterNote: { en: 'After: Sunlit caramel ribbons with mirror silk gloss', ar: 'بعد: تدرج كراميل متناغم ولمعان حريري طبيعي' },
      specialistName: { en: 'Reem Al-Harbi', ar: 'ريم الحربي' },
      durationLabel: { en: '180 mins', ar: '١٨٠ دقيقة' },
      imageUrl: IMAGES.balayageWaves,
    },
    {
      id: 'lb-2',
      title: { en: 'Champagne Pearl Russian Gel Manicure', ar: 'مناكير روسي بلون اللؤلؤ الشامبانيا' },
      category: { en: 'Nail Artistry', ar: 'فن الأظافر' },
      beforeNote: { en: 'Before: Delicate cuticles & short brittle nails', ar: 'قبل: أظافر هشة وجفاف الجلد المحيط' },
      afterNote: { en: 'After: Clean sculpted apex with glazed champagne sheen', ar: 'بعد: تنظيف روسي متقن مع طلاء لؤلؤي ناعم' },
      specialistName: { en: 'Lujain Al-Juhani', ar: 'لجين الجهني' },
      durationLabel: { en: '75 mins', ar: '٧٥ دقيقة' },
      imageUrl: IMAGES.gelNailArt,
    },
    {
      id: 'lb-3',
      title: { en: 'Sculpted Velvet Hollywood Blowout', ar: 'تمويج هوليوود المخملي الكثيف' },
      category: { en: 'Evening Styling', ar: 'تسريحات السهرة' },
      beforeNote: { en: 'Before: Flat texture before evening gala', ar: 'قبل: شعر باهت بدون كثافة قبل السهرة' },
      afterNote: { en: 'After: Luminous voluminous waves held with silk shield', ar: 'بعد: تمويج هوليوود لامع وثابت طوال الأمسية' },
      specialistName: { en: 'Reem Al-Harbi', ar: 'ريم الحربي' },
      durationLabel: { en: '60 mins', ar: '٦٠ دقيقة' },
      imageUrl: IMAGES.hollywoodBlowout,
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'bk-1001',
      referenceCode: 'LYN-2401',
      clientName: 'Amira Al-Mansoor',
      clientNameLocalized: { en: 'Amira Al-Mansoor', ar: 'أميرة المنصور' },
      clientPhone: '0554829103',
      clientEmail: 'amira.almansoor@example.com',
      language: 'en',
      location: 'in_salon',
      specialistId: 'spc-reem',
      specialistName: { en: 'Reem Al-Harbi', ar: 'ريم الحربي' },
      date: today,
      timeSlotId: '11:30',
      items: [
        {
          id: 'srv-keratin-silk',
          kind: 'service',
          name: { en: 'Silk Keratin & Protein Hair Therapy', ar: 'علاج الكيراتين الحريري وبروتين الشعر' },
          priceSar: 680,
          durationMins: 150,
          quantity: 1,
        },
        {
          id: 'prd-argan-elixir',
          kind: 'product',
          name: { en: 'Botanical Argan & Silk Hair Elixir', ar: 'إكسير الأرغان النباتي وحرير الشعر' },
          priceSar: 165,
          durationMins: 0,
          quantity: 1,
        },
      ],
      totalDurationMins: 150,
      totalSar: 845,
      homeServiceFeeSar: 0,
      status: 'ready_or_en_route',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note: { en: 'Appointment confirmed at Al-Sultana Sanctuary', ar: 'تم تأكيد الموعد في فرع سلطانة' },
        },
        {
          status: 'preparing',
          timestamp: nowIso,
          note: { en: 'Reem Al-Harbi assigned and preparing your Keratin ritual', ar: 'تم تعيين الخبيرة ريم الحربي وتجهيز جلسة الكيراتين' },
        },
        {
          status: 'ready_or_en_route',
          timestamp: nowIso,
          note: { en: 'Private Suite Two is warm and ready for your arrival', ar: 'الجناح الخاص رقم اثنان جاهز لاستقبالكِ الآن' },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-1002',
      referenceCode: 'LYN-2402',
      clientName: 'Nouf Al-Shammari',
      clientNameLocalized: { en: 'Nouf Al-Shammari', ar: 'نوف الشمري' },
      clientPhone: '0507391844',
      clientEmail: 'nouf.alshammari@example.com',
      language: 'ar',
      location: 'home_service',
      madinahDistrictId: 'aziziyah',
      madinahDistrictLocalized: { en: 'Al-Aziziyah', ar: 'حي العزيزية' },
      addressNotes: 'Villa 14, ladies north entrance',
      specialistId: 'spc-nora',
      specialistName: { en: 'Nora Al-Otaibi', ar: 'نورة العتيبي' },
      date: today,
      timeSlotId: '14:30',
      items: [
        {
          id: 'srv-vip-home-bridal',
          kind: 'service',
          name: { en: 'Private At-Home Bridal & Event Service', ar: 'الخدمة المنزلية الخاصة للعرائس والمناسبات' },
          priceSar: 980,
          durationMins: 150,
          quantity: 1,
        },
      ],
      totalDurationMins: 150,
      totalSar: 1130,
      homeServiceFeeSar: HOME_SERVICE_FEE_SAR,
      status: 'preparing',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note: { en: 'Private Home Service confirmed for Al-Aziziyah', ar: 'تم تأكيد الخدمة المنزلية لحي العزيزية' },
        },
        {
          status: 'preparing',
          timestamp: nowIso,
          note: { en: 'Nora Al-Otaibi sanitizing and packing the illuminated vanity trunk', ar: 'الخبيرة نورة العتيبي تقوم بتعقيم وتجهيز حقيبة التجميل المضيئة' },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-1003',
      referenceCode: 'LYN-2403',
      clientName: 'Lama Al-Rifai',
      clientNameLocalized: { en: 'Lama Al-Rifai', ar: 'لمى الرفاعي' },
      clientPhone: '0549123308',
      clientEmail: 'lama.rifai@example.com',
      language: 'en',
      location: 'in_salon',
      specialistId: 'spc-sara',
      specialistName: { en: 'Sara Al-Ghamdi', ar: 'سارة الغامدي' },
      date: today,
      timeSlotId: '16:00',
      items: [
        {
          id: 'srv-royal-hammam',
          kind: 'service',
          name: { en: 'Authentic Moroccan Hammam & Black Soap Ritual', ar: 'الحمام المغربي الأصيل وطقوس الصابون البلدي' },
          priceSar: 440,
          durationMins: 90,
          quantity: 1,
        },
        {
          id: 'srv-rose-pedicure',
          kind: 'service',
          name: { en: 'Luxury Spa Pedicure & Rose Scrub', ar: 'بديكير السبا الملكي ومقشر الورد الطائفي' },
          priceSar: 240,
          durationMins: 70,
          quantity: 1,
        },
      ],
      totalDurationMins: 160,
      totalSar: 680,
      homeServiceFeeSar: 0,
      status: 'confirmed',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note: { en: 'Hammam suite reserved with Sara Al-Ghamdi', ar: 'تم حجز جناح الحمام المغربي مع سارة الغامدي' },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-1004',
      referenceCode: 'LYN-2404',
      clientName: 'Rawan Al-Juhani',
      clientNameLocalized: { en: 'Rawan Al-Juhani', ar: 'روان الجهني' },
      clientPhone: '0562108891',
      clientEmail: 'rawan.juhani@example.com',
      language: 'ar',
      location: 'in_salon',
      specialistId: 'spc-nora',
      specialistName: { en: 'Nora Al-Otaibi', ar: 'نورة العتيبي' },
      date: today,
      timeSlotId: '19:00',
      items: [
        {
          id: 'srv-bridal-couture',
          kind: 'service',
          name: { en: 'Royal Bridal Makeup & Hair Styling', ar: 'مكياج وتسريحة العروس الملكية' },
          priceSar: 2450,
          durationMins: 210,
          quantity: 1,
        },
      ],
      totalDurationMins: 210,
      totalSar: 2450,
      homeServiceFeeSar: 0,
      status: 'confirmed',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note: { en: 'Private Bridal Suite reserved for evening session', ar: 'تم حجز جناح العروس الخاص للفترة المسائية' },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-1005',
      referenceCode: 'LYN-2405',
      clientName: 'Amira Al-Mansoor',
      clientNameLocalized: { en: 'Amira Al-Mansoor', ar: 'أميرة المنصور' },
      clientPhone: '0554829103',
      clientEmail: 'amira.almansoor@example.com',
      language: 'en',
      location: 'home_service',
      madinahDistrictId: 'sultana',
      madinahDistrictLocalized: { en: 'Al-Sultana', ar: 'حي سلطانة' },
      specialistId: 'spc-lujain',
      specialistName: { en: 'Lujain Al-Juhani', ar: 'لجين الجهني' },
      date: today,
      timeSlotId: '10:00',
      items: [
        {
          id: 'srv-gel-nail-art',
          kind: 'service',
          name: { en: 'Gel Extension & French Nail Artistry', ar: 'تطويل الأظافر بالجل وفن الفرنش اللؤلؤي' },
          priceSar: 260,
          durationMins: 75,
          quantity: 1,
        },
      ],
      totalDurationMins: 75,
      totalSar: 410,
      homeServiceFeeSar: HOME_SERVICE_FEE_SAR,
      status: 'completed',
      statusHistory: [
        {
          status: 'confirmed',
          timestamp: nowIso,
          note: { en: 'Private Home Service confirmed', ar: 'تم تأكيد الخدمة المنزلية' },
        },
        {
          status: 'completed',
          timestamp: nowIso,
          note: { en: 'Session completed — thank-you email dispatched', ar: 'اكتملت الجلسة — تم إرسال رسالة الشكر' },
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const rsvps: EventRsvp[] = [
    {
      id: 'rsvp-1',
      promotionId: 'prm-skincare-masterclass',
      promotionTitle: {
        en: 'Glass-Skin & Bridal Prep Atelier Evening',
        ar: 'أمسية أسرار البشرة الزجاجية وتجهيز العروس',
      },
      clientName: 'Yara Al-Ghamdi',
      clientNameLocalized: { en: 'Yara Al-Ghamdi', ar: 'يارا الغامدي' },
      clientPhone: '0559812345',
      clientEmail: 'yara.ghamdi@example.com',
      guests: 2,
      language: 'en',
      createdAt: nowIso,
    },
  ];

  const emailLogs: EmailNotificationPreview[] = [
    {
      id: 'eml-seed-1',
      mode: process.env.RESEND_API_KEY ? 'live' : 'simulation',
      to: 'amira.almansoor@example.com',
      subject: {
        en: 'Your Private Suite is Ready — Layan Beauty Lounge (LYN-2401)',
        ar: 'جناحكِ الخاص جاهز الآن — صالون ليان للتجميل (LYN-2401)',
      },
      trigger: 'status_updated',
      summary: {
        en: 'Private Suite Two is warm and ready with Reem Al-Harbi for Silk Keratin & Protein Hair Therapy.',
        ar: 'الجناح الخاص جاهز لاستقبالكِ الآن مع ريم الحربي لجلسة علاج الكيراتين الحريري وبروتين الشعر.',
      },
      language: 'en',
      referenceCode: 'LYN-2401',
      sentAt: nowIso,
    },
  ];

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    salonWhatsApp: DEFAULT_SALON_WHATSAPP,
    services,
    products,
    specialists,
    promotions,
    reviews,
    lookbook,
    bookings,
    rsvps,
    emailLogs,
  };
}
