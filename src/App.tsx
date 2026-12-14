import { useCallback, useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type {
  Booking,
  EmailNotificationPreview,
  Language,
  PromotionEvent,
  PublicCatalogState,
} from './types';
import { formatNumber, UI_COPY } from './i18n';
import { WelcomeModal } from './components/WelcomeModal';
import { ResendToast } from './components/ResendToast';
import { Storefront } from './components/Storefront';
import { BookingFlow, LiveTrackerView } from './components/BookingFlow';
import { AdminDashboard } from './components/AdminDashboard';
import { WhatsAppConcierge } from './components/WhatsAppConcierge';

type AppView = 'storefront' | 'booking' | 'tracker' | 'admin';

function isAdminUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const cleanHash = window.location.hash.replace(/\/+$/, '').toLowerCase();
  return cleanPath === '/admin' || cleanPath.endsWith('/admin') || cleanHash === '#/admin';
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<AppView>(() => (isAdminUrl() ? 'admin' : 'storefront'));
  const [showWelcome, setShowWelcome] = useState<boolean>(() => !isAdminUrl());
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  // Admin Bearer token held strictly in React memory
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<PublicCatalogState | null>(null);
  const [loadError, setLoadError] = useState<string>('');

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Record<string, number>>({});
  const [preselectedSpecialistId, setPreselectedSpecialistId] = useState<string | undefined>(undefined);

  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [toastEmail, setToastEmail] = useState<EmailNotificationPreview | null>(null);

  // Sync HTML dir, lang, and document title strictly to active language
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.title = UI_COPY.pageTitle[lang];
  }, [lang]);

  // Listen to browser URL changes so /admin always opens the Owner Admin Panel directly
  useEffect(() => {
    function syncViewWithUrl() {
      if (isAdminUrl()) {
        setView('admin');
        setShowWelcome(false);
        setMobileNavOpen(false);
      } else {
        setView((prev) => (prev === 'admin' ? 'storefront' : prev));
      }
    }
    window.addEventListener('popstate', syncViewWithUrl);
    window.addEventListener('hashchange', syncViewWithUrl);
    return () => {
      window.removeEventListener('popstate', syncViewWithUrl);
      window.removeEventListener('hashchange', syncViewWithUrl);
    };
  }, []);

  const exitAdminPathIfNeeded = useCallback(() => {
    if (isAdminUrl()) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load salon catalog');
      const data = (await res.json()) as PublicCatalogState;
      setCatalog(data);
      setLoadError('');
    } catch {
      setLoadError(
        lang === 'ar'
          ? 'تعذر تحميل بيانات الصالون، يرجى تحديث الصفحة.'
          : 'Unable to reach Layan Beauty Lounge server. Please refresh.'
      );
    }
  }, [lang]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const refreshTrackedBooking = useCallback(async (refCode: string) => {
    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(refCode)}`);
      if (res.ok) {
        const json = (await res.json()) as { booking: Booking };
        setActiveBooking(json.booking);
        return true;
      }
    } catch {
      // ignore transient network errors
    }
    return false;
  }, []);

  useEffect(() => {
    const es = new EventSource('/api/events/stream');
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          referenceCode?: string;
        };
        if (msg.type === 'catalog_updated') {
          fetchCatalog();
        }
        if (
          msg.type === 'booking_updated' &&
          msg.referenceCode &&
          activeBooking &&
          activeBooking.referenceCode.toUpperCase() === msg.referenceCode.toUpperCase()
        ) {
          refreshTrackedBooking(msg.referenceCode);
        }
      } catch {
        // ignore keepalive frames
      }
    };
    return () => es.close();
  }, [fetchCatalog, activeBooking, refreshTrackedBooking]);

  useEffect(() => {
    if (!toastEmail) return;
    const timer = setTimeout(() => setToastEmail(null), 9000);
    return () => clearTimeout(timer);
  }, [toastEmail]);

  function handleToggleService(serviceId: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
  }

  function handleAddProduct(productId: string) {
    setSelectedProducts((prev) => ({
      ...prev,
      [productId]: Math.min(5, (prev[productId] || 0) + 1),
    }));
  }

  function handleRemoveProduct(productId: string) {
    setSelectedProducts((prev) => {
      const next = (prev[productId] || 0) - 1;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  }

  function handleBookPackage(promo: PromotionEvent) {
    if (promo.linkedServiceIds && promo.linkedServiceIds.length > 0) {
      setSelectedServiceIds(promo.linkedServiceIds);
    }
    setPreselectedSpecialistId(undefined);
    exitAdminPathIfNeeded();
    setView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBookWithSpecialist(specialistId: string) {
    setPreselectedSpecialistId(specialistId);
    exitAdminPathIfNeeded();
    setView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function navigateSection(sectionId: string) {
    setMobileNavOpen(false);
    exitAdminPathIfNeeded();
    if (view !== 'storefront') {
      setView('storefront');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async function handleTrackByCode(code: string): Promise<boolean> {
    const ok = await refreshTrackedBooking(code);
    if (ok) {
      exitAdminPathIfNeeded();
      setView('tracker');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return ok;
  }

  const totalBagCount =
    selectedServiceIds.length +
    Object.values(selectedProducts).reduce((sum, n) => sum + n, 0);

  return (
    <div className="min-h-screen bg-[#FAF7F4] text-[#1F171A] flex flex-col">
      {/* Compact Single-Line Mobile-First Announcement Bar (Customer Site Only) */}
      {view !== 'admin' && (
        <div className="bg-[#1F171A] text-[#FAF7F4] border-b border-[#C69C53]/30">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-9 flex items-center justify-center gap-2 text-[11px] sm:text-xs">
            <span className="truncate font-medium tracking-wide text-[#EFE2DC]">
              {UI_COPY.announcement.text[lang]}
            </span>
            <span aria-hidden="true" className="text-[#C69C53] shrink-0">·</span>
            <button
              type="button"
              onClick={() => {
                exitAdminPathIfNeeded();
                setMobileNavOpen(false);
                setView('booking');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-semibold text-[#C69C53] hover:text-[#FAF7F4] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {UI_COPY.announcement.cta[lang]}
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Editorial Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF7F4]/95 backdrop-blur-md border-b border-[#E4D5CD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Single-line Brand Wordmark (100% language isolated) */}
          <button
            type="button"
            onClick={() => {
              exitAdminPathIfNeeded();
              setMobileNavOpen(false);
              setView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-editorial text-lg sm:text-2xl font-semibold tracking-tight text-[#1F171A] whitespace-nowrap shrink-0 cursor-pointer truncate max-w-[185px] sm:max-w-none"
          >
            {UI_COPY.brandName[lang]}
          </button>

          {/* Zone 2: Clean Single-Line Customer Nav Links */}
          {view !== 'admin' && (
            <nav
              aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
              className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5F4E54]"
            >
              <button
                type="button"
                onClick={() => navigateSection('services')}
                className="hover:text-[#1F171A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {UI_COPY.nav.services[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('packages')}
                className="hover:text-[#1F171A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {UI_COPY.nav.packages[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('specialists')}
                className="hover:text-[#1F171A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {UI_COPY.nav.specialists[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('track')}
                className="hover:text-[#1F171A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {UI_COPY.nav.track[lang]}
              </button>
            </nav>
          )}

          {/* Zone 3: Language Switcher (EN / عربي) + Primary Gold CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              role="group"
              aria-label={lang === 'ar' ? 'تبديل اللغة' : 'Language switcher'}
              className="inline-flex items-center p-0.5 rounded-lg bg-[#EFE2DC] border border-[#E4D5CD] text-xs font-medium shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[32px] px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#1F171A] text-[#FAF7F4]'
                    : 'text-[#5F4E54] hover:text-[#1F171A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`min-h-[32px] px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'ar'
                    ? 'bg-[#1F171A] text-[#FAF7F4]'
                    : 'text-[#5F4E54] hover:text-[#1F171A]'
                }`}
              >
                عربي
              </button>
            </div>

            {view !== 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    exitAdminPathIfNeeded();
                    setView('booking');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#C69C53] text-[#1F171A] text-xs font-semibold hover:bg-[#D5AE69] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {UI_COPY.nav.bookNow[lang]}
                  {totalBagCount > 0 ? ` (${formatNumber(totalBagCount, lang)})` : ''}
                </button>

                <button
                  type="button"
                  onClick={() => setMobileNavOpen((v) => !v)}
                  aria-label={lang === 'ar' ? 'فتح القائمة' : 'Toggle menu'}
                  className="md:hidden min-w-[44px] min-h-[44px] -me-2 flex items-center justify-center rounded-lg text-[#1F171A] hover:bg-[#EFE2DC] cursor-pointer"
                >
                  {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Drawer Menu (100% Customer-Facing) */}
        {mobileNavOpen && view !== 'admin' && (
          <div className="md:hidden border-t border-[#E4D5CD] bg-[#FAF7F4] px-4 pt-2 pb-5 shadow-xl">
            <div className="divide-y divide-[#EFE2DC] text-sm">
              <button
                type="button"
                onClick={() => navigateSection('services')}
                className="flex items-center w-full min-h-[48px] text-start text-[#1F171A] font-medium cursor-pointer"
              >
                {UI_COPY.nav.services[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('packages')}
                className="flex items-center w-full min-h-[48px] text-start text-[#1F171A] font-medium cursor-pointer"
              >
                {UI_COPY.nav.packages[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('specialists')}
                className="flex items-center w-full min-h-[48px] text-start text-[#1F171A] font-medium cursor-pointer"
              >
                {UI_COPY.nav.specialists[lang]}
              </button>
              <button
                type="button"
                onClick={() => navigateSection('track')}
                className="flex items-center w-full min-h-[48px] text-start text-[#1F171A] font-medium cursor-pointer"
              >
                {UI_COPY.nav.track[lang]}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setView('booking');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full min-h-[48px] mt-3 py-3 rounded-xl bg-[#C69C53] text-[#1F171A] text-sm font-semibold gold-cta-glow active:scale-[0.98] transition-all cursor-pointer"
            >
              {UI_COPY.nav.bookNow[lang]}
              {totalBagCount > 0 ? ` (${formatNumber(totalBagCount, lang)})` : ''}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {loadError && !catalog && (
          <div className="max-w-lg mx-auto my-20 p-6 bg-white border border-[#E4D5CD] rounded-2xl text-center space-y-3">
            <p className="text-sm text-[#1F171A]">{loadError}</p>
            <button
              type="button"
              onClick={fetchCatalog}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#1F171A] text-[#FAF7F4] text-xs font-medium cursor-pointer"
            >
              {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </div>
        )}

        {!catalog && !loadError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
            <div className="h-10 w-64 bg-[#EFE2DC] rounded-lg animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="h-80 bg-[#EFE2DC] rounded-2xl animate-pulse" />
              <div className="h-80 bg-[#EFE2DC] rounded-2xl animate-pulse" />
            </div>
          </div>
        )}

        {catalog && view === 'storefront' && (
          <Storefront
            lang={lang}
            catalog={catalog}
            selectedServiceIds={selectedServiceIds}
            selectedProducts={selectedProducts}
            onToggleService={handleToggleService}
            onAddProduct={handleAddProduct}
            onRemoveProduct={handleRemoveProduct}
            onBookPackage={handleBookPackage}
            onBookWithSpecialist={handleBookWithSpecialist}
            onProceedToBooking={() => {
              setView('booking');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onTrackByCode={handleTrackByCode}
            onEmailPreview={(email) => setToastEmail(email)}
            onRefreshCatalog={fetchCatalog}
          />
        )}

        {catalog && view === 'booking' && (
          <BookingFlow
            lang={lang}
            catalog={catalog}
            selectedServiceIds={selectedServiceIds}
            selectedProducts={selectedProducts}
            preselectedSpecialistId={preselectedSpecialistId}
            onToggleService={handleToggleService}
            onAddProduct={handleAddProduct}
            onRemoveProduct={handleRemoveProduct}
            onBackToSalon={() => {
              setView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBookingCreated={(booking, emailPreview) => {
              setActiveBooking(booking);
              setSelectedServiceIds([]);
              setSelectedProducts({});
              setPreselectedSpecialistId(undefined);
              if (emailPreview) setToastEmail(emailPreview);
              setView('tracker');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {catalog && view === 'tracker' && activeBooking && (
          <LiveTrackerView
            booking={activeBooking}
            lang={lang}
            salonWhatsApp={catalog.salonWhatsApp}
            onBackToSalon={() => {
              exitAdminPathIfNeeded();
              setView('storefront');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {catalog && view === 'admin' && (
          <AdminDashboard
            lang={lang}
            token={adminToken}
            passcodeRequired={catalog.adminPasscodeRequired}
            autoDemoLogin={false}
            onAuthenticated={(tok) => setAdminToken(tok)}
            onLogout={() => {
              setAdminToken(null);
            }}
            onBackToSite={() => {
              exitAdminPathIfNeeded();
              setView('storefront');
              fetchCatalog();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEmailPreview={(email) => setToastEmail(email)}
            onInspectTracker={(booking) => {
              setActiveBooking(booking);
              setView('tracker');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCatalogMutated={fetchCatalog}
          />
        )}
      </main>

      {view !== 'admin' && (
        <WelcomeModal
          open={showWelcome}
          lang={lang}
          onChangeLang={(next) => setLang(next)}
          onExplore={() => setShowWelcome(false)}
          onBookNow={() => {
            setShowWelcome(false);
            setView('booking');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <ResendToast
        email={toastEmail}
        lang={lang}
        onDismiss={() => setToastEmail(null)}
      />

      {catalog && view !== 'admin' && (
        <WhatsAppConcierge
          lang={lang}
          phoneDigits={catalog.salonWhatsApp}
          selectedServices={catalog.services.filter((s) => selectedServiceIds.includes(s.id))}
          selectedProducts={Object.entries(selectedProducts)
            .map(([id, qty]) => {
              const product = catalog.products.find((p) => p.id === id);
              return product && qty > 0 ? { product, qty } : null;
            })
            .filter((entry): entry is { product: (typeof catalog.products)[number]; qty: number } =>
              Boolean(entry)
            )}
          liftForBagBar={(view === 'storefront' && totalBagCount > 0) || view === 'booking'}
        />
      )}
    </div>
  );
}
