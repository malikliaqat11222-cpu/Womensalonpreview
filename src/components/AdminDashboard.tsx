import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck2,
  Check,
  Edit3,
  ExternalLink,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AdminOverviewResponse,
  Booking,
  BookingStatus,
  EmailNotificationPreview,
  Language,
  PromotionEvent,
  PromotionType,
  SalonService,
  ServiceCategory,
  Specialist,
} from '../types';
import {
  CATEGORY_LABELS,
  formatDuration,
  formatNumber,
  formatSar,
  formatTimeSlot,
  getStatusLabel,
  PROMO_TYPE_LABELS,
  SERVICE_IMAGE_GALLERY,
} from '../i18n';
import { SafeImage } from './SafeImage';
import { SpecialistPortrait } from './SpecialistPortrait';
import { apiFetch, subscribeSalonEvents } from '../lib/apiClient';

interface AdminDashboardProps {
  lang: Language;
  token: string | null;
  passcodeRequired: boolean;
  onAuthenticated: (token: string) => void;
  onLogout: () => void;
  onBackToSite: () => void;
  onEmailPreview: (email: EmailNotificationPreview) => void;
  onInspectTracker: (booking: Booking) => void;
  onCatalogMutated: () => void;
  autoDemoLogin?: boolean;
}

type AdminTab = 'overview' | 'bookings' | 'services' | 'promotions' | 'staff';

interface AdminPayload extends AdminOverviewResponse {
  salonWhatsApp: string;
  services: SalonService[];
  promotions: PromotionEvent[];
  specialists: Specialist[];
}

export function AdminDashboard({
  lang,
  token,
  passcodeRequired,
  onAuthenticated,
  onLogout,
  onBackToSite,
  onEmailPreview,
  onInspectTracker,
  onCatalogMutated,
  autoDemoLogin = false,
}: AdminDashboardProps) {
  const isAr = lang === 'ar';

  const [tab, setTab] = useState<AdminTab>('overview');
  const [passcode, setPasscode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingFilter, setBookingFilter] = useState<'all' | 'in_salon' | 'home_service'>('all');
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const [whatsappInput, setWhatsappInput] = useState('');
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [whatsappSaved, setWhatsappSaved] = useState(false);
  const [whatsappError, setWhatsappError] = useState('');

  // Add/Edit Service Form State (includes dedicated image field + upload + live preview)
  const [showAddService, setShowAddService] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [srvForm, setSrvForm] = useState({
    category: 'hair' as ServiceCategory,
    nameEn: '',
    nameAr: '',
    descEn: '',
    descAr: '',
    priceSar: '380',
    durationMins: '75',
    isSpecialOffer: false,
    isHomeEligible: true,
    imageUrl: SERVICE_IMAGE_GALLERY[1].url,
  });

  // Add Promotion Form State
  const [showAddPromo, setShowAddPromo] = useState(false);
  const [promoForm, setPromoForm] = useState({
    type: 'offer' as PromotionType,
    titleEn: '',
    titleAr: '',
    subtitleEn: '',
    subtitleAr: '',
    descEn: '',
    descAr: '',
    priceSar: '490',
    discountNoteEn: 'Morning Spa Privilege',
    discountNoteAr: 'خصم السبا الصباحي',
    eventDateEn: '',
    eventDateAr: '',
    imageUrl: SERVICE_IMAGE_GALLERY[0].url,
  });

  const handleLogin = useCallback(
    async (suppliedPasscode?: string) => {
      setLoginError('');
      setLoginLoading(true);
      try {
        const res = await apiFetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode: suppliedPasscode ?? passcode }),
        });
        const body = await res.json();
        if (!res.ok) {
          setLoginError(
            isAr ? 'رمز المرور غير صحيح.' : body.error || 'Authentication failed.'
          );
        } else if (body.token) {
          onAuthenticated(body.token);
        }
      } catch {
        setLoginError(isAr ? 'تعذر الاتصال بالخادم.' : 'Network error. Please retry.');
      } finally {
        setLoginLoading(false);
      }
    },
    [isAr, onAuthenticated, passcode]
  );

  useEffect(() => {
    if (autoDemoLogin && !token && !passcodeRequired) {
      handleLogin('');
    }
  }, [autoDemoLogin, token, passcodeRequired, handleLogin]);

  const fetchAdminData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminPayload;
        setData(json);
        setWhatsappInput((prev) => prev || json.salonWhatsApp || '');
      }
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  async function handleSaveWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setWhatsappError('');
    setWhatsappSaved(false);
    setSavingWhatsapp(true);
    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ salonWhatsApp: whatsappInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setWhatsappError(
          isAr
            ? 'يرجى إدخال رقم واتساب صحيح مع رمز الدولة.'
            : json.error || 'Invalid WhatsApp number.'
        );
      } else {
        setWhatsappInput(json.salonWhatsApp);
        setWhatsappSaved(true);
        onCatalogMutated();
        setTimeout(() => setWhatsappSaved(false), 3000);
      }
    } catch {
      setWhatsappError(isAr ? 'تعذر حفظ الرقم حالياً.' : 'Network error saving number.');
    } finally {
      setSavingWhatsapp(false);
    }
  }

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  useEffect(() => {
    if (!token) return;
    return subscribeSalonEvents(() => {
      fetchAdminData();
    });
  }, [token, fetchAdminData]);

  async function handleStatusUpdate(booking: Booking, status: BookingStatus) {
    if (!token) return;
    setBusyBookingId(booking.id);
    try {
      const payload: Record<string, unknown> = { status };
      if (status === 'rescheduled') {
        payload.timeSlotId = '17:30';
      }
      const res = await apiFetch(`/api/admin/bookings/${booking.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        if (json.emailPreview) onEmailPreview(json.emailPreview);
        await fetchAdminData();
      }
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleServiceFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadError('');

    if (file.size > 2.2 * 1024 * 1024) {
      setUploadError(
        isAr ? 'يجب أن يكون حجم الصورة أقل من ٢ ميجابايت.' : 'Image must be smaller than 2.2 MB.'
      );
      return;
    }

    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch('/api/admin/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) {
        setUploadError(
          isAr ? 'يرجى اختيار صورة بصيغة مقبولة.' : json.error || 'Upload failed.'
        );
      } else if (json.imageUrl) {
        setSrvForm((prev) => ({ ...prev, imageUrl: json.imageUrl }));
      }
    } catch {
      setUploadError(isAr ? 'تعذر رفع الصورة حالياً.' : 'Unable to upload image right now.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    const url = editingServiceId
      ? `/api/admin/services/${editingServiceId}`
      : '/api/admin/services';
    const method = editingServiceId ? 'PATCH' : 'POST';

    const res = await apiFetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...srvForm,
        priceSar: Number(srvForm.priceSar),
        durationMins: Number(srvForm.durationMins),
      }),
    });

    if (res.ok) {
      setShowAddService(false);
      setEditingServiceId(null);
      setUploadError('');
      setSrvForm({
        category: 'hair',
        nameEn: '',
        nameAr: '',
        descEn: '',
        descAr: '',
        priceSar: '380',
        durationMins: '75',
        isSpecialOffer: false,
        isHomeEligible: true,
        imageUrl: SERVICE_IMAGE_GALLERY[1].url,
      });
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  function startEditService(srv: SalonService) {
    setEditingServiceId(srv.id);
    setUploadError('');
    setSrvForm({
      category: srv.category,
      nameEn: srv.name.en,
      nameAr: srv.name.ar,
      descEn: srv.description.en,
      descAr: srv.description.ar,
      priceSar: String(srv.priceSar),
      durationMins: String(srv.durationMins),
      isSpecialOffer: srv.isSpecialOffer,
      isHomeEligible: srv.isHomeEligible,
      imageUrl: srv.imageUrl,
    });
    setShowAddService(true);
  }

  async function handleToggleSpecialOffer(srv: SalonService) {
    if (!token) return;
    const res = await apiFetch(`/api/admin/services/${srv.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isSpecialOffer: !srv.isSpecialOffer }),
    });
    if (res.ok) {
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  async function handleDeleteService(id: string) {
    if (!token) return;
    const res = await apiFetch(`/api/admin/services/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  async function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const res = await apiFetch('/api/admin/promotions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...promoForm,
        priceSar: promoForm.priceSar ? Number(promoForm.priceSar) : undefined,
      }),
    });
    if (res.ok) {
      setShowAddPromo(false);
      setPromoForm({
        type: 'offer',
        titleEn: '',
        titleAr: '',
        subtitleEn: '',
        subtitleAr: '',
        descEn: '',
        descAr: '',
        priceSar: '490',
        discountNoteEn: 'Morning Spa Privilege',
        discountNoteAr: 'خصم السبا الصباحي',
        eventDateEn: '',
        eventDateAr: '',
        imageUrl: SERVICE_IMAGE_GALLERY[0].url,
      });
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  async function handleTogglePromo(promo: PromotionEvent) {
    if (!token) return;
    const res = await apiFetch(`/api/admin/promotions/${promo.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ active: !promo.active }),
    });
    if (res.ok) {
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  async function handleDeletePromo(id: string) {
    if (!token) return;
    const res = await apiFetch(`/api/admin/promotions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  async function handleToggleSpecialist(spec: Specialist) {
    if (!token) return;
    const res = await apiFetch(`/api/admin/specialists/${spec.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ available: !spec.available }),
    });
    if (res.ok) {
      await fetchAdminData();
      onCatalogMutated();
    }
  }

  // 1-Click Demo Login Screen
  if (!token) {
    return (
      <section className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#C69C53]/40 rounded-2xl overflow-hidden shadow-lg">
          <div className="bg-[#1F171A] px-6 py-8 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-white/10 text-[#C69C53] mx-auto flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#FAF7F4]">
              {isAr ? 'لوحة تحكم مالكة الصالون' : 'Owner Executive Control Center'}
            </h1>
            <p className="text-xs text-[#EFE2DC]/85 max-w-sm mx-auto leading-relaxed">
              {isAr
                ? 'إدارة الحجوزات اليومية، صور الخدمات والأسعار، العروض الموسمية، وحالات الخبيرات في الوقت الفعلي.'
                : 'Manage live appointments, private home dispatch, service photography, SAR prices, seasonal offers, and artists in real time.'}
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {passcodeRequired ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleLogin();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-[#1F171A] mb-1.5">
                    {isAr ? 'رمز مرور المالكة' : 'Owner Passcode'}
                  </label>
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg bg-[#FAF7F4] border border-[#D8C5BC] text-sm"
                  />
                </div>
                {loginError && <p className="text-xs text-red-700">{loginError}</p>}
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] cursor-pointer"
                >
                  {loginLoading
                    ? isAr
                      ? 'جاري الدخول...'
                      : 'Signing in...'
                    : isAr
                      ? 'دخول لوحة المالكة'
                      : 'Sign In to Owner Panel'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[#5F4E54] leading-relaxed text-center">
                  {isAr
                    ? 'دخول تجريبي فوري بضغطة واحدة — كل تعديل في الصور أو الأسعار أو الحالات يظهر مباشرة على موقع العميلات.'
                    : 'Instant one-click demo access—every photo update, price change, offer, or status update syncs immediately to the customer storefront.'}
                </p>
                {loginError && <p className="text-xs text-red-700 text-center">{loginError}</p>}
                <button
                  type="button"
                  disabled={loginLoading}
                  onClick={() => handleLogin('')}
                  className="w-full py-3.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow hover:bg-[#D5AE69] transition-all cursor-pointer"
                >
                  {loginLoading
                    ? isAr
                      ? 'جاري فتح لوحة المالكة...'
                      : 'Opening Executive Panel...'
                    : isAr
                      ? 'دخول تجريبي فوري (بضغطة واحدة)'
                      : 'One-Click Demo Owner Login'}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onBackToSite}
              className="w-full py-2 text-xs font-medium text-[#5F4E54] hover:text-[#1F171A] cursor-pointer"
            >
              {isAr ? 'العودة إلى موقع الصالون' : 'Return to Customer Website'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const navItems: Array<{ id: AdminTab; icon: typeof LayoutDashboard; label: string }> = [
    { id: 'overview', icon: LayoutDashboard, label: isAr ? 'نظرة اليوم' : "Today's Overview" },
    { id: 'bookings', icon: CalendarCheck2, label: isAr ? 'الحجوزات والتوجيه' : 'Appointments & Dispatch' },
    { id: 'services', icon: Scissors, label: isAr ? 'الخدمات والصور والأسعار' : 'Services, Photos & Prices' },
    { id: 'promotions', icon: Sparkles, label: isAr ? 'العروض والفعاليات' : 'Offers & Events' },
    { id: 'staff', icon: Users, label: isAr ? 'الخبيرات والعميلات' : 'Artists & Clients' },
  ];

  const filteredBookings = (data?.bookings || []).filter((b) =>
    bookingFilter === 'all' ? true : b.location === bookingFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Sidebar (Compact horizontal swipeable header on mobile, vertical sidebar on lg+) */}
        <aside className="lg:col-span-3 bg-white border border-[#E4D5CD] rounded-2xl p-3.5 sm:p-4 space-y-3.5 lg:space-y-4">
          <div className="px-1.5 sm:px-2 pb-3 border-b border-[#EFE2DC] flex items-center justify-between gap-3 lg:block">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#8E6B28]">
                {isAr ? 'مركز إدارة الصالون' : 'Owner Control Center'}
              </p>
              <p className="font-editorial text-xl sm:text-2xl font-semibold text-[#1F171A] mt-0.5 truncate">
                {isAr ? 'ليان الحربي' : 'Layan Al-Harbi'}
              </p>
              <p className="text-xs text-[#5F4E54] truncate">
                {isAr ? 'فرع سلطانة · المدينة المنورة' : 'Al-Sultana Sanctuary · Madinah'}
              </p>
            </div>
          </div>

          <nav
            aria-label={isAr ? 'أقسام لوحة المالكة' : 'Owner panel navigation'}
            className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0 -mx-1 px-1 lg:mx-0 lg:px-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 lg:shrink lg:w-full min-h-[42px] flex items-center gap-2 px-3.5 lg:px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-start whitespace-nowrap ${
                    active
                      ? 'bg-[#1F171A] text-[#FAF7F4]'
                      : 'bg-[#FAF7F4] lg:bg-transparent text-[#5F4E54] hover:text-[#1F171A] hover:bg-[#EFE2DC]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C69C53]' : ''}`} />
                  <span className="lg:truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[#EFE2DC] grid grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-1.5">
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full min-h-[42px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#EFE2DC] text-[#1F171A] text-xs font-semibold hover:bg-[#E4D5CD] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isAr ? 'موقع العميلات' : 'Customer Site'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[42px] flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E4D5CD] lg:border-transparent text-xs text-[#5F4E54] hover:text-[#1F171A] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {loading && !data ? (
            <div className="bg-white border border-[#E4D5CD] rounded-2xl p-10 text-center text-sm text-[#5F4E54]">
              {isAr ? 'جاري تحميل بيانات الصالون...' : 'Loading salon operations...'}
            </div>
          ) : null}

          {/* TAB 1: OVERVIEW */}
          {data && tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[#5F4E54]">
                  {isAr ? 'لوحة المالكة / نظرة اليوم' : 'Owner Panel / Today Overview'}
                </p>
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F171A]">
                  {isAr ? 'ملخص عمليات صالون ليان اليوم' : "Today's Salon Performance"}
                </h1>
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'عميلات اليوم' : "Today's Booked Clients"}
                  </p>
                  <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F171A] mt-2 tabular-nums">
                    {formatNumber(data.metrics.todayBookedClients, lang)}
                  </p>
                  <p className="text-[11px] text-[#8E6B28] mt-1 tabular-nums">
                    {formatNumber(data.metrics.totalRsvps, lang)}{' '}
                    {isAr ? 'تسجيل فعاليات' : 'event reservations'}
                  </p>
                </div>

                <div className="bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'الإيراد المتوقع اليوم' : "Today's Expected Revenue"}
                  </p>
                  <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F171A] mt-2 tabular-nums">
                    {formatSar(data.metrics.todayExpectedRevenueSar, lang)}
                  </p>
                  <p className="text-[11px] text-[#5F4E54] mt-1">
                    {isAr ? 'شامل الخدمات ومنتجات العناية' : 'Services and home-care'}
                  </p>
                </div>

                <div className="bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'في الصالون مقابل المنزل' : 'In-Salon vs. Home Split'}
                  </p>
                  <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F171A] mt-2 tabular-nums">
                    {formatNumber(data.metrics.inSalonCount, lang)} /{' '}
                    {formatNumber(data.metrics.homeServiceCount, lang)}
                  </p>
                  <p className="text-[11px] text-[#5F4E54] mt-1">
                    {isAr ? 'أجنحة الصالون / الخدمة المنزلية' : 'Private suites / Home service'}
                  </p>
                </div>

                <div className="bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'الخدمة الأكثر طلباً اليوم' : 'Most Booked Ritual'}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-[#1F171A] mt-2 leading-snug">
                    {data.metrics.mostBookedService[lang]}
                  </p>
                  <p className="text-[11px] text-[#8E6B28] mt-1">
                    {isAr ? 'الأعلى طلباً اليوم' : 'Top requested today'}
                  </p>
                </div>
              </div>

              {/* Owner Live WhatsApp Concierge Number Setting */}
              <form
                onSubmit={handleSaveWhatsApp}
                className="bg-[#FAF7F4] border border-[#C69C53]/45 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#1F171A] text-[#C69C53] flex items-center justify-center shrink-0 mt-0.5">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#1F171A]">
                      {isAr ? 'رقم واتساب استقبال الصالون المباشر' : 'Live Salon WhatsApp Concierge Number'}
                    </p>
                    <p className="text-xs text-[#5F4E54] mt-0.5">
                      {isAr
                        ? 'حدّثي الرقم هنا لربط زر واتساب وملخصات الحجز الفورية بهاتف الصالون فوراً.'
                        : 'Update your Saudi WhatsApp number to route all concierge inquiries and booking shares live.'}
                    </p>
                    {whatsappError && (
                      <p className="text-xs text-red-700 font-medium mt-1">{whatsappError}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0">
                  <input
                    type="tel"
                    inputMode="tel"
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(e.target.value)}
                    placeholder={isAr ? '٩٦٦٥٥٠٠٠٤٨١٠' : '966550004810'}
                    aria-label={isAr ? 'رقم واتساب الصالون' : 'Salon WhatsApp number'}
                    className="w-full sm:w-44 min-h-[44px] px-3.5 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-xs font-mono text-[#1F171A] focus:border-[#C69C53] outline-none tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={savingWhatsapp}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-xs font-semibold hover:bg-[#31252A] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {whatsappSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#C69C53]" />
                        <span>{isAr ? 'تم الحفظ' : 'Saved'}</span>
                      </>
                    ) : (
                      <span>{savingWhatsapp ? (isAr ? 'حفظ...' : 'Saving...') : isAr ? 'حفظ الرقم' : 'Save Number'}</span>
                    )}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-[#E4D5CD] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {isAr ? 'الجدول اليومي للحجوزات' : 'Daily Schedule Timeline'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="text-xs font-semibold text-[#8E6B28] hover:text-[#1F171A] cursor-pointer"
                  >
                    {isAr ? 'إدارة كل الحجوزات ←' : 'Manage All Dispatch →'}
                  </button>
                </div>

                <div className="divide-y divide-[#EFE2DC]">
                  {data.bookings.slice(0, 6).map((bk) => (
                    <div
                      key={bk.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-24 shrink-0 text-xs font-semibold text-[#1F171A] tabular-nums pt-0.5">
                          {formatTimeSlot(bk.timeSlotId, lang)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#1F171A]">
                            {bk.clientNameLocalized?.[lang] || bk.clientName}{' '}
                            <span className="font-mono text-xs font-normal text-[#5F4E54]">
                              · {bk.referenceCode}
                            </span>
                          </p>
                          <p className="text-xs text-[#5F4E54] mt-0.5">
                            {bk.items.map((i) => i.name[lang]).join(' · ')}
                          </p>
                          <p className="text-[11px] text-[#8E6B28] mt-0.5">
                            {bk.specialistName[lang]} ·{' '}
                            {bk.location === 'home_service'
                              ? `${isAr ? 'خدمة منزلية' : 'Home Service'} (${bk.madinahDistrictLocalized?.[lang] || ''})`
                              : isAr
                                ? 'في الصالون'
                                : 'In-Salon Suite'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 sm:justify-end">
                        <span className="text-xs font-semibold text-[#1F171A] tabular-nums">
                          {formatSar(bk.totalSar, lang)}
                        </span>
                        <span className="text-xs text-[#5F4E54]">
                          {getStatusLabel(bk.status, bk.location, lang)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E4D5CD] rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#8E6B28]" />
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {isAr ? 'سجل إشعارات البريد التلقائية' : 'Automated Resend Email Activity'}
                  </h2>
                </div>
                <div className="divide-y divide-[#EFE2DC] text-xs">
                  {data.emailLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-[#1F171A]">{log.subject[lang]}</p>
                        <p className="text-[#5F4E54]">
                          {log.to} ·{' '}
                          {log.mode === 'live'
                            ? isAr
                              ? 'إرسال مباشر'
                              : 'Resend Live'
                            : isAr
                              ? 'معاينة تلقائية'
                              : 'Resend Preview'}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#8E6B28] tabular-nums shrink-0">
                        {new Date(log.sentAt).toLocaleTimeString(isAr ? 'ar-SA' : 'en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: APPOINTMENTS & DISPATCH */}
          {data && tab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'لوحة المالكة / الحجوزات والتوجيه' : 'Owner Panel / Appointments & Dispatch'}
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F171A]">
                    {isAr ? 'إدارة الحجوزات والخدمة المنزلية' : 'Live Appointment & Dispatch Manager'}
                  </h1>
                  <p className="text-xs text-[#5F4E54] mt-1">
                    {isAr
                      ? 'كل نقرة تحديث ترسل إشعاراً بريدياً للعميلة وتحدّث شاشة التتبع المباشر فوراً.'
                      : 'Every status update instantly updates the client’s live tracker and triggers a Resend email.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#EFE2DC] rounded-lg self-stretch sm:self-start overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'all', label: isAr ? 'الكل' : 'All' },
                      { id: 'in_salon', label: isAr ? 'في الصالون' : 'In-Salon' },
                      { id: 'home_service', label: isAr ? 'خدمة منزلية' : 'Home Service' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBookingFilter(f.id)}
                      className={`flex-1 sm:flex-initial min-h-[40px] px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                        bookingFilter === f.id
                          ? 'bg-[#1F171A] text-[#FAF7F4]'
                          : 'text-[#5F4E54] hover:text-[#1F171A]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredBookings.map((bk) => {
                  const isBusy = busyBookingId === bk.id;
                  const isHome = bk.location === 'home_service';
                  return (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E4D5CD] rounded-2xl p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F4E54]">
                            <span className="font-mono font-semibold text-[#1F171A]">
                              {bk.referenceCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {bk.date} · {formatTimeSlot(bk.timeSlotId, lang)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#8E6B28]">
                              {isHome
                                ? `${isAr ? 'الخدمة المنزلية' : 'Home Service'} (${bk.madinahDistrictLocalized?.[lang] || ''})`
                                : isAr
                                  ? 'جناح الصالون'
                                  : 'In-Salon Suite'}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-[#1F171A]">
                            {bk.clientNameLocalized?.[lang] || bk.clientName}
                          </h3>
                          <p className="text-xs text-[#5F4E54] break-words">
                            {bk.clientPhone} · {bk.clientEmail} · {isAr ? 'الخبيرة:' : 'Artist:'}{' '}
                            <strong className="text-[#1F171A]">{bk.specialistName[lang]}</strong>
                          </p>
                          <p className="text-xs text-[#1F171A] pt-1">
                            {bk.items.map((i) => i.name[lang]).join(' · ')}
                          </p>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EFE2DC]">
                          <div>
                            <p className="font-editorial text-2xl font-bold text-[#1F171A] tabular-nums">
                              {formatSar(bk.totalSar, lang)}
                            </p>
                            <p className="text-xs font-semibold text-[#8E6B28]">
                              {getStatusLabel(bk.status, bk.location, lang)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspectTracker(bk)}
                            className="min-h-[36px] text-xs sm:text-[11px] underline underline-offset-4 text-[#5F4E54] hover:text-[#1F171A] cursor-pointer"
                          >
                            {isAr ? 'معاينة شاشة تتبّع العميلة' : 'Open Client Live Tracker'}
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#EFE2DC] flex flex-wrap items-center gap-2">
                        {(
                          [
                            {
                              status: 'confirmed' as const,
                              label: isAr ? 'تأكيد الحجز' : 'Confirm Booking',
                            },
                            {
                              status: 'preparing' as const,
                              label: isAr ? 'تجهيز الجناح والخبيرة' : 'Suite Prepared',
                            },
                            {
                              status: 'ready_or_en_route' as const,
                              label: isHome
                                ? isAr
                                  ? 'الخبيرة في الطريق'
                                  : 'Beautician En Route'
                                : isAr
                                  ? 'الجناح جاهز لكِ'
                                  : 'Suite Ready',
                            },
                            {
                              status: 'completed' as const,
                              label: isAr ? 'اكتملت الخدمة' : 'Completed',
                            },
                            {
                              status: 'rescheduled' as const,
                              label: isAr ? 'إعادة جدولة' : 'Reschedule',
                            },
                          ] as const
                        ).map((action) => {
                          const isCurrent = bk.status === action.status;
                          return (
                            <button
                              key={action.status}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusUpdate(bk, action.status)}
                              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                                isCurrent
                                  ? 'bg-[#1F171A] text-[#FAF7F4]'
                                  : 'bg-[#EFE2DC] text-[#1F171A] hover:bg-[#C69C53]'
                              }`}
                            >
                              {isCurrent && <Check className="w-3.5 h-3.5 text-[#C69C53]" />}
                              <span>{action.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SERVICES, DEDICATED PHOTOS & PRICING MANAGER */}
          {data && tab === 'services' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'لوحة المالكة / الخدمات والصور والأسعار' : 'Owner Panel / Services, Photos & Pricing'}
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F171A]">
                    {isAr ? 'إدارة قائمة الخدمات والصور والأسعار' : 'Services, Photography & Price Manager'}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingServiceId(null);
                    setUploadError('');
                    setShowAddService((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة خدمة جديدة' : 'Add Beauty Service'}</span>
                </button>
              </div>

              {showAddService && (
                <form
                  onSubmit={handleSaveService}
                  className="bg-[#EFE2DC] border border-[#C69C53] rounded-2xl p-6 space-y-6"
                >
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {editingServiceId
                      ? isAr
                        ? 'تعديل بيانات وصورة الخدمة'
                        : 'Edit Service Details & Photo'
                      : isAr
                        ? 'إضافة خدمة جديدة بصورة مخصصة'
                        : 'Create New Beauty Service With Photo'}
                  </h2>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Form Fields */}
                    <div className="lg:col-span-8 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-[#1F171A] mb-1">
                            {isAr ? 'اسم الخدمة (بالعربية)' : 'Service Title (English)'}
                          </label>
                          <input
                            type="text"
                            required
                            value={isAr ? srvForm.nameAr : srvForm.nameEn}
                            onChange={(e) =>
                              setSrvForm(
                                isAr
                                  ? { ...srvForm, nameAr: e.target.value }
                                  : { ...srvForm, nameEn: e.target.value }
                              )
                            }
                            placeholder={
                              isAr ? 'مثال: جلسة الكافيار الملكية للشعر' : 'e.g. Royal Caviar Hair Ritual'
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#1F171A] mb-1">
                            {isAr ? 'اسم الخدمة (بالإنجليزية)' : 'Service Title (Arabic)'}
                          </label>
                          <input
                            type="text"
                            required
                            value={isAr ? srvForm.nameEn : srvForm.nameAr}
                            onChange={(e) =>
                              setSrvForm(
                                isAr
                                  ? { ...srvForm, nameEn: e.target.value }
                                  : { ...srvForm, nameAr: e.target.value }
                              )
                            }
                            placeholder={
                              isAr ? 'الاسم المقابل باللغة الإنجليزية' : 'Matching Arabic title'
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#1F171A] mb-1">
                            {isAr ? 'وصف الخدمة (بالعربية)' : 'Service Description (English)'}
                          </label>
                          <input
                            type="text"
                            value={isAr ? srvForm.descAr : srvForm.descEn}
                            onChange={(e) =>
                              setSrvForm(
                                isAr
                                  ? { ...srvForm, descAr: e.target.value }
                                  : { ...srvForm, descEn: e.target.value }
                              )
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#1F171A] mb-1">
                            {isAr ? 'وصف الخدمة (بالإنجليزية)' : 'Service Description (Arabic)'}
                          </label>
                          <input
                            type="text"
                            value={isAr ? srvForm.descEn : srvForm.descAr}
                            onChange={(e) =>
                              setSrvForm(
                                isAr
                                  ? { ...srvForm, descEn: e.target.value }
                                  : { ...srvForm, descAr: e.target.value }
                              )
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#1F171A] mb-1">
                            {isAr ? 'التصنيف' : 'Category'}
                          </label>
                          <select
                            value={srvForm.category}
                            onChange={(e) =>
                              setSrvForm({ ...srvForm, category: e.target.value as ServiceCategory })
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                          >
                            {(
                              ['bridal_makeup', 'hair', 'hammam_spa', 'nails', 'skincare', 'home_service'] as const
                            ).map((cat) => (
                              <option key={cat} value={cat}>
                                {CATEGORY_LABELS[cat][lang]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-[#1F171A] mb-1">
                              {isAr ? 'السعر (ر.س)' : 'Price (SAR)'}
                            </label>
                            <input
                              type="number"
                              min={20}
                              required
                              value={srvForm.priceSar}
                              onChange={(e) => setSrvForm({ ...srvForm, priceSar: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#1F171A] mb-1">
                              {isAr ? 'المدة (دقيقة)' : 'Duration (mins)'}
                            </label>
                            <input
                              type="number"
                              min={15}
                              required
                              value={srvForm.durationMins}
                              onChange={(e) => setSrvForm({ ...srvForm, durationMins: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Dedicated Service Image Field: Upload, URL, or Curated Luxury Gallery */}
                      <div className="space-y-3 pt-3 border-t border-[#D8C5BC]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F171A]">
                            <ImagePlus className="w-4 h-4 text-[#8E6B28]" />
                            <span>
                              {isAr ? 'صورة الخدمة المخصصة' : 'Dedicated Service Photograph'}
                            </span>
                          </label>

                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-[11px] font-medium hover:bg-[#31252A] cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-[#C69C53]" />
                            <span>
                              {uploadingImage
                                ? isAr
                                  ? 'جاري الرفع...'
                                  : 'Uploading...'
                                : isAr
                                  ? 'رفع صورة من جهازكِ'
                                  : 'Upload Photo File'}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handleServiceFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>

                        <input
                          type="text"
                          value={srvForm.imageUrl}
                          onChange={(e) => setSrvForm({ ...srvForm, imageUrl: e.target.value })}
                          placeholder={
                            isAr
                              ? 'رابط الصورة أو اختاري من المعرض أدناه'
                              : 'Paste secure image URL or pick from salon gallery below'
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8C5BC] text-xs"
                        />
                        {uploadError && <p className="text-xs text-red-700">{uploadError}</p>}

                        <div className="grid grid-cols-5 gap-2">
                          {SERVICE_IMAGE_GALLERY.map((item) => {
                            const active = srvForm.imageUrl === item.url;
                            return (
                              <button
                                key={item.url}
                                type="button"
                                onClick={() => setSrvForm({ ...srvForm, imageUrl: item.url })}
                                title={item.label[lang]}
                                className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                                  active
                                    ? 'border-[#C69C53] ring-2 ring-[#1F171A]'
                                    : 'border-transparent opacity-80 hover:opacity-100'
                                }`}
                              >
                                <SafeImage
                                  src={item.url}
                                  alt={item.label[lang]}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 text-xs pt-1">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={srvForm.isSpecialOffer}
                            onChange={(e) =>
                              setSrvForm({ ...srvForm, isSpecialOffer: e.target.checked })
                            }
                          />
                          <span>{isAr ? 'تمييز كعرض خاص' : 'Highlight as Special Offer'}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={srvForm.isHomeEligible}
                            onChange={(e) =>
                              setSrvForm({ ...srvForm, isHomeEligible: e.target.checked })
                            }
                          />
                          <span>{isAr ? 'متاح للخدمة المنزلية' : 'Eligible for Home Service'}</span>
                        </label>
                      </div>
                    </div>

                    {/* Right Live Arched Card Preview */}
                    <div className="lg:col-span-4 bg-white border border-[#C69C53]/45 rounded-2xl p-4 space-y-3">
                      <p className="text-[11px] font-semibold text-[#8E6B28]">
                        {isAr ? 'معاينة فورية لبطاقة الخدمة' : 'Live Editorial Card Preview'}
                      </p>
                      <div className="aspect-[4/3] rounded-t-[100px] rounded-b-lg overflow-hidden bg-[#EFE2DC] border border-[#C69C53]/30">
                        <SafeImage
                          src={srvForm.imageUrl}
                          alt={isAr ? srvForm.nameAr || 'معاينة' : srvForm.nameEn || 'Preview'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] text-[#5F4E54]">
                          {CATEGORY_LABELS[srvForm.category][lang]} ·{' '}
                          {formatDuration(Number(srvForm.durationMins) || 60, lang)}
                        </p>
                        <p className="font-editorial text-xl font-semibold text-[#1F171A] leading-snug">
                          {(isAr ? srvForm.nameAr : srvForm.nameEn) ||
                            (isAr ? 'عنوان الخدمة الجديدة' : 'New Sanctuary Ritual')}
                        </p>
                        <p className="font-editorial text-lg font-bold text-[#8E6B28] tabular-nums">
                          {formatSar(Number(srvForm.priceSar) || 0, lang)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2 border-t border-[#D8C5BC]">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-xs font-semibold hover:bg-[#31252A] cursor-pointer"
                    >
                      {editingServiceId
                        ? isAr
                          ? 'حفظ التعديلات على الموقع فوراً'
                          : 'Save Live Changes'
                        : isAr
                          ? 'نشر الخدمة على الموقع فوراً'
                          : 'Publish Service Live'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddService(false);
                        setEditingServiceId(null);
                      }}
                      className="px-4 py-2.5 rounded-lg text-xs text-[#5F4E54] hover:text-[#1F171A] cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-[#E4D5CD] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-[#EFE2DC] border-b border-[#E4D5CD] text-[#5F4E54]">
                      <tr>
                        <th className="py-3 px-4 font-semibold text-start">
                          {isAr ? 'الخدمة والصورة' : 'Service & Photo'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-start">
                          {isAr ? 'المدة' : 'Duration'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-end">
                          {isAr ? 'السعر' : 'Price'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-start">
                          {isAr ? 'عرض خاص' : 'Special Offer'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-end">
                          {isAr ? 'إجراءات' : 'Actions'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE2DC]">
                      {data.services.map((srv) => (
                        <tr key={srv.id} className="hover:bg-[#FAF7F4]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-12 rounded-t-full rounded-b-md overflow-hidden bg-[#EFE2DC] shrink-0 border border-[#C69C53]/30">
                                <SafeImage
                                  src={srv.imageUrl}
                                  alt={srv.name[lang]}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-[#1F171A]">{srv.name[lang]}</p>
                                <p className="text-[11px] text-[#5F4E54]">
                                  {CATEGORY_LABELS[srv.category][lang]}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 tabular-nums text-[#5F4E54]">
                            {formatDuration(srv.durationMins, lang)}
                          </td>
                          <td className="py-3 px-4 text-end font-semibold text-[#1F171A] tabular-nums">
                            {formatSar(srv.priceSar, lang)}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleSpecialOffer(srv)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                                srv.isSpecialOffer
                                  ? 'bg-[#1F171A] text-[#C69C53]'
                                  : 'bg-[#EFE2DC] text-[#5F4E54] hover:text-[#1F171A]'
                              }`}
                            >
                              {srv.isSpecialOffer
                                ? isAr
                                  ? 'مفعّل'
                                  : 'Active'
                                : isAr
                                  ? 'عادي'
                                  : 'Standard'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-end">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditService(srv)}
                                aria-label={isAr ? 'تعديل الخدمة' : 'Edit service'}
                                className="p-1.5 rounded-md text-[#5F4E54] hover:text-[#1F171A] hover:bg-[#EFE2DC] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteService(srv.id)}
                                aria-label={isAr ? 'حذف الخدمة' : 'Delete service'}
                                className="p-1.5 rounded-md text-[#5F4E54] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: OFFERS & EVENTS */}
          {data && tab === 'promotions' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5F4E54]">
                    {isAr ? 'لوحة المالكة / العروض والفعاليات' : 'Owner Panel / Offers & Events'}
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F171A]">
                    {isAr ? 'إدارة العروض الموسمية والفعاليات' : 'Seasonal Promotions & Events Manager'}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddPromo((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'نشر عرض أو فعالية' : 'New Offer or Event'}</span>
                </button>
              </div>

              {showAddPromo && (
                <form
                  onSubmit={handleCreatePromo}
                  className="bg-[#EFE2DC] border border-[#C69C53] rounded-2xl p-6 space-y-4"
                >
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {isAr ? 'إنشاء عرض موسمي أو فعالية جديدة' : 'Publish New Promotion or Event'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {isAr ? 'العنوان (بالعربية)' : 'Title (English)'}
                      </label>
                      <input
                        type="text"
                        required
                        value={isAr ? promoForm.titleAr : promoForm.titleEn}
                        onChange={(e) =>
                          setPromoForm(
                            isAr
                              ? { ...promoForm, titleAr: e.target.value }
                              : { ...promoForm, titleEn: e.target.value }
                          )
                        }
                        className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {isAr ? 'العنوان (بالإنجليزية)' : 'Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        required
                        value={isAr ? promoForm.titleEn : promoForm.titleAr}
                        onChange={(e) =>
                          setPromoForm(
                            isAr
                              ? { ...promoForm, titleEn: e.target.value }
                              : { ...promoForm, titleAr: e.target.value }
                          )
                        }
                        className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {isAr ? 'الوصف (بالعربية)' : 'Description (English)'}
                      </label>
                      <input
                        type="text"
                        value={isAr ? promoForm.descAr : promoForm.descEn}
                        onChange={(e) =>
                          setPromoForm(
                            isAr
                              ? { ...promoForm, descAr: e.target.value }
                              : { ...promoForm, descEn: e.target.value }
                          )
                        }
                        className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {isAr ? 'الوصف (بالإنجليزية)' : 'Description (Arabic)'}
                      </label>
                      <input
                        type="text"
                        value={isAr ? promoForm.descEn : promoForm.descAr}
                        onChange={(e) =>
                          setPromoForm(
                            isAr
                              ? { ...promoForm, descEn: e.target.value }
                              : { ...promoForm, descAr: e.target.value }
                          )
                        }
                        className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          {isAr ? 'النوع' : 'Type'}
                        </label>
                        <select
                          value={promoForm.type}
                          onChange={(e) =>
                            setPromoForm({ ...promoForm, type: e.target.value as PromotionType })
                          }
                          className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                        >
                          <option value="offer">{PROMO_TYPE_LABELS.offer[lang]}</option>
                          <option value="package">{PROMO_TYPE_LABELS.package[lang]}</option>
                          <option value="event">{PROMO_TYPE_LABELS.event[lang]}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          {isAr ? 'السعر (ر.س)' : 'Price (SAR)'}
                        </label>
                        <input
                          type="number"
                          value={promoForm.priceSar}
                          onChange={(e) => setPromoForm({ ...promoForm, priceSar: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm tabular-nums"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        {isAr ? 'الصورة المختارة' : 'Editorial Photograph'}
                      </label>
                      <select
                        value={promoForm.imageUrl}
                        onChange={(e) => setPromoForm({ ...promoForm, imageUrl: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#D8C5BC] text-sm"
                      >
                        {SERVICE_IMAGE_GALLERY.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-xs font-semibold hover:bg-[#31252A] cursor-pointer"
                    >
                      {isAr ? 'نشر على الصفحة الرئيسية فوراً' : 'Publish to Homepage Live'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddPromo(false)}
                      className="px-4 py-2.5 text-xs text-[#5F4E54] cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="bg-white border border-[#E4D5CD] rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#8E6B28]">
                          {PROMO_TYPE_LABELS[promo.type][lang]}
                        </span>
                        <span className="tabular-nums text-[#5F4E54]">
                          {formatNumber(promo.rsvpCount, lang)}{' '}
                          {isAr ? 'ضيفة مسجّلة' : 'reservations'}
                        </span>
                      </div>
                      <h3 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                        {promo.title[lang]}
                      </h3>
                      <p className="text-xs text-[#5F4E54] leading-relaxed">
                        {promo.description[lang]}
                      </p>
                      {promo.priceSar !== undefined && (
                        <p className="text-sm font-semibold text-[#1F171A] tabular-nums pt-1">
                          {formatSar(promo.priceSar, lang)}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-[#EFE2DC] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleTogglePromo(promo)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          promo.active
                            ? 'bg-[#1F171A] text-[#FAF7F4]'
                            : 'bg-[#EFE2DC] text-[#5F4E54]'
                        }`}
                      >
                        {promo.active
                          ? isAr
                            ? 'ظاهر على الموقع'
                            : 'Live on Site'
                          : isAr
                            ? 'مخفي'
                            : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePromo(promo.id)}
                        className="p-1.5 rounded-md text-[#5F4E54] hover:text-red-700 cursor-pointer"
                        aria-label={isAr ? 'حذف العرض' : 'Delete promotion'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: ARTISTS & CLIENT DIRECTORY */}
          {data && tab === 'staff' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs text-[#5F4E54]">
                  {isAr ? 'لوحة المالكة / الخبيرات والعميلات' : 'Owner Panel / Artists & Client Directory'}
                </p>
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1F171A]">
                  {isAr ? 'فريق الخبيرات وسجل العميلات' : 'Female Artists & Repeat Clients'}
                </h1>
              </div>

              <div className="bg-white border border-[#E4D5CD] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                  {isAr ? 'حالة تواجد الخبيرات اليوم' : 'Artist Availability (Syncs Live to Booking)'}
                </h2>
                <div className="divide-y divide-[#EFE2DC]">
                  {data.specialists.map((spec) => (
                    <div key={spec.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <SpecialistPortrait
                          variant={spec.portraitVariant}
                          initials={spec.initials[lang]}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#1F171A]">{spec.name[lang]}</p>
                          <p className="text-xs text-[#5F4E54]">
                            {spec.role[lang]} · ★ {spec.rating.toFixed(1)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSpecialist(spec)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          spec.available
                            ? 'bg-[#1F171A] text-[#FAF7F4]'
                            : 'bg-[#EFE2DC] text-[#5F4E54] border border-[#D8C5BC]'
                        }`}
                      >
                        {spec.available
                          ? isAr
                            ? 'متاحة للحجز'
                            : 'Available'
                          : isAr
                            ? 'في إجازة'
                            : 'Off Duty'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E4D5CD] rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-[#EFE2DC]">
                  <h2 className="font-editorial text-2xl font-semibold text-[#1F171A]">
                    {isAr ? 'دليل العميلات وسجل الزيارات' : 'Repeat Client Visit History'}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-[#EFE2DC] border-b border-[#E4D5CD] text-[#5F4E54]">
                      <tr>
                        <th className="py-3 px-4 font-semibold text-start">
                          {isAr ? 'العميلة' : 'Client'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-start">
                          {isAr ? 'الخدمة المفضلة' : 'Favorite Ritual'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-end">
                          {isAr ? 'الزيارات' : 'Visits'}
                        </th>
                        <th className="py-3 px-4 font-semibold text-end">
                          {isAr ? 'إجمالي الإنفاق' : 'Total Spend'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE2DC]">
                      {data.clients.map((client) => (
                        <tr key={client.email} className="hover:bg-[#FAF7F4]">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#1F171A]">
                              {client.nameLocalized?.[lang] || client.name}
                            </p>
                            <p className="text-[11px] text-[#5F4E54]">
                              {client.phone} · {client.email}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-[#1F171A]">{client.favoriteService[lang]}</td>
                          <td className="py-3 px-4 text-end tabular-nums font-medium">
                            {formatNumber(client.visitsCount, lang)}
                          </td>
                          <td className="py-3 px-4 text-end tabular-nums font-semibold text-[#1F171A]">
                            {formatSar(client.totalSpentSar, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
