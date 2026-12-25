import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ConfigProvider } from './context/ConfigContext';
import { I18nProvider } from './i18n';
import { Layout } from './components/Layout';
import { captureTracking } from './lib/browser';
import { track } from './lib/pixel';
const Home = lazy(() => import('./pages/Home'));
import MindPage from './pages/MindPage';

const SeoHead = lazy(() => import('./components/SeoHead').then((m) => ({ default: m.SeoHead })));
const TarotPage = lazy(() => import('./pages/TarotPage'));
const ManifestPage = lazy(() => import('./pages/ManifestPage'));
const ProductFlow = lazy(() => import('./pages/ProductFlow'));
const ReportPage = lazy(() => import('./pages/ReportPage'));
const FindReportPage = lazy(() => import('./pages/FindReportPage'));
const SamplePage = lazy(() => import('./pages/SamplePage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const PricingPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PricingPage })));
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })));
const TermsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })));
const RefundPolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.RefundPolicyPage })));
const ShippingPolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ShippingPolicyPage })));
const DisclaimerPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.DisclaimerPage })));
const NotFoundPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.NotFoundPage })));
const GrihaPraveshPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/griha-pravesh-2027.json')]).then(([m, d]) => ({
    default: () => <m.GrihaPraveshPage data={d.default} />,
  })),
);
const VehicleMuhuratPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/vehicle-2027.json')]).then(([m, d]) => ({
    default: () => <m.VehicleMuhuratPage data={d.default} />,
  })),
);
const BusinessMuhuratPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/business-2027.json')]).then(([m, d]) => ({
    default: () => <m.BusinessMuhuratPage data={d.default} />,
  })),
);
const MarriageMuhuratPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/marriage-2027.json')]).then(([m, d]) => ({
    default: () => <m.MarriageMuhuratPage data={d.default} />,
  })),
);
const EngagementMuhuratPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/engagement-2027.json')]).then(([m, d]) => ({
    default: () => <m.EngagementMuhuratPage data={d.default} />,
  })),
);
const BlockedDatesPage = lazy(() =>
  Promise.all([import('./pages/SeoContentPages'), import('./data/seo/blocked-2027.json')]).then(([m, d]) => ({
    default: () => <m.BlockedDatesPage data={d.default} />,
  })),
);
const VarshphalGuidePage = lazy(() => import('./pages/SeoContentPages').then((m) => ({ default: m.VarshphalGuidePage })));
const GunaMilanGuidePage = lazy(() => import('./pages/SeoContentPages').then((m) => ({ default: m.GunaMilanGuidePage })));
const LoveByDobGuidePage = lazy(() => import('./pages/SeoContentPages').then((m) => ({ default: m.LoveByDobGuidePage })));
const KpAstrologyGuidePage = lazy(() => import('./pages/SeoContentPages').then((m) => ({ default: m.KpAstrologyGuidePage })));
const SitemapPage = lazy(() => import('./pages/SitemapPage'));

function RouteObserver() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    track('PageView');
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-4">
      <div className="h-8 w-48 bg-night/10 rounded-xl animate-pulse" />
      <div className="h-40 w-full bg-night/5 rounded-2xl animate-pulse" />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    captureTracking();
  }, []);

  return (
    <BrowserRouter>
      <I18nProvider>
        <ConfigProvider>
          <RouteObserver />
          <Suspense fallback={null}><SeoHead /></Suspense>
          <Layout>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<MindPage />} />
                <Route path="/mind" element={<MindPage />} />
                <Route path="/tarot" element={<TarotPage />} />
                <Route path="/manifest" element={<ManifestPage />} />
                <Route path="/reports" element={<Home />} />
                <Route path="/varshphal" element={<ProductFlow key="varshphal" product="varshphal" />} />
                <Route path="/love" element={<ProductFlow key="love" product="love" />} />
                <Route path="/muhurat" element={<ProductFlow key="muhurat" product="muhurat" />} />
                <Route path="/report/:id" element={<ReportPage />} />
                <Route path="/find-report" element={<FindReportPage />} />
                <Route path="/sample/:product" element={<SamplePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/refund-policy" element={<RefundPolicyPage />} />
                <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/griha-pravesh-muhurat-2027" element={<GrihaPraveshPage />} />
                <Route path="/gaadi-kharidne-ka-shubh-muhurat-2027" element={<VehicleMuhuratPage />} />
                <Route path="/business-shuru-karne-ka-muhurat-2027" element={<BusinessMuhuratPage />} />
                <Route path="/shaadi-muhurat-2027" element={<MarriageMuhuratPage />} />
                <Route path="/sagai-engagement-muhurat-2027" element={<EngagementMuhuratPage />} />
                <Route path="/kharmas-chaturmas-2027-dates" element={<BlockedDatesPage />} />
                <Route path="/varshphal-2027" element={<VarshphalGuidePage />} />
                <Route path="/guna-milan-kya-hai" element={<GunaMilanGuidePage />} />
                <Route path="/love-compatibility-by-date-of-birth" element={<LoveByDobGuidePage />} />
                <Route path="/kp-astrology-kya-hai" element={<KpAstrologyGuidePage />} />
                <Route path="/sitemap" element={<SitemapPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
        </ConfigProvider>
      </I18nProvider>
    </BrowserRouter>
  );
}
