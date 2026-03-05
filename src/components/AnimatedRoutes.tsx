import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PageLoader } from "@/components/PageLoader";
import { PageTransition } from "@/components/PageTransition";

// Eagerly load critical pages
import Index from "@/pages/Index";
import Auth from "@/pages/Auth";

// Lazy load client pages
const ClientDashboard = lazy(() => import("@/pages/ClientDashboard"));
const BookGuard = lazy(() => import("@/pages/BookGuard"));
const BrowseGuards = lazy(() => import("@/pages/BrowseGuards"));
const LiveTracking = lazy(() => import("@/pages/LiveTracking"));
const ServiceHistory = lazy(() => import("@/pages/ServiceHistory"));
const AlertsPage = lazy(() => import("@/pages/AlertsPage"));
const SupportChat = lazy(() => import("@/pages/SupportChat"));
const ClientMessages = lazy(() => import("@/pages/ClientMessages"));
const Settings = lazy(() => import("@/pages/Settings"));
const Subscription = lazy(() => import("@/pages/Subscription"));
const BillingHistory = lazy(() => import("@/pages/BillingHistory"));

// Lazy load guard pages
const GuardDashboard = lazy(() => import("@/pages/GuardDashboard"));
const GuardRegistration = lazy(() => import("@/pages/GuardRegistration"));
const GuardProfile = lazy(() => import("@/pages/GuardProfile"));
const GuardShifts = lazy(() => import("@/pages/GuardShifts"));
const GuardPatrol = lazy(() => import("@/pages/GuardPatrol"));
const GuardIncidents = lazy(() => import("@/pages/GuardIncidents"));
const GuardMessages = lazy(() => import("@/pages/GuardMessages"));

// Lazy load utility pages
const Install = lazy(() => import("@/pages/Install"));
const NotFound = lazy(() => import("@/pages/NotFound"));

// Lazy load legal/public pages
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const CookiePolicy = lazy(() => import("@/pages/CookiePolicy"));
const Contact = lazy(() => import("@/pages/Contact"));

export function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Index /></PageTransition>} />
          <Route path="/install" element={<PageTransition><Install /></PageTransition>} />
          <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
          
          {/* Client Routes */}
          <Route path="/client" element={<ProtectedRoute requiredRole="client"><PageTransition><ClientDashboard /></PageTransition></ProtectedRoute>} />
          <Route path="/client/book" element={<ProtectedRoute requiredRole="client"><PageTransition><BookGuard /></PageTransition></ProtectedRoute>} />
          <Route path="/client/browse" element={<ProtectedRoute requiredRole="client"><PageTransition><BrowseGuards /></PageTransition></ProtectedRoute>} />
          <Route path="/client/tracking" element={<ProtectedRoute requiredRole="client"><PageTransition><LiveTracking /></PageTransition></ProtectedRoute>} />
          <Route path="/client/history" element={<ProtectedRoute requiredRole="client"><PageTransition><ServiceHistory /></PageTransition></ProtectedRoute>} />
          <Route path="/client/alerts" element={<ProtectedRoute requiredRole="client"><PageTransition><AlertsPage /></PageTransition></ProtectedRoute>} />
          <Route path="/client/chat" element={<ProtectedRoute requiredRole="client"><PageTransition><SupportChat /></PageTransition></ProtectedRoute>} />
          <Route path="/client/messages" element={<ProtectedRoute requiredRole="client"><PageTransition><ClientMessages /></PageTransition></ProtectedRoute>} />
          
          {/* Settings Route - accessible by all roles */}
          <Route path="/settings" element={<ProtectedRoute><PageTransition><Settings /></PageTransition></ProtectedRoute>} />
          <Route path="/subscription" element={<ProtectedRoute requiredRole="client"><PageTransition><Subscription /></PageTransition></ProtectedRoute>} />
          <Route path="/billing" element={<ProtectedRoute requiredRole="client"><PageTransition><BillingHistory /></PageTransition></ProtectedRoute>} />
          
          {/* Guard Routes */}
          <Route path="/guard" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardDashboard /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/register" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardRegistration /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/profile" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardProfile /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/shifts" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardShifts /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/patrol" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardPatrol /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/incidents" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardIncidents /></PageTransition></ProtectedRoute>} />
          <Route path="/guard/messages" element={<ProtectedRoute requiredRole="guard"><PageTransition><GuardMessages /></PageTransition></ProtectedRoute>} />
          
          {/* Public/Legal Pages */}
          <Route path="/privacy" element={<PageTransition><PrivacyPolicy /></PageTransition>} />
          <Route path="/terms" element={<PageTransition><TermsOfService /></PageTransition>} />
          <Route path="/cookies" element={<PageTransition><CookiePolicy /></PageTransition>} />
          <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
          <Route path="/login" element={<PageTransition><Auth /></PageTransition>} />
          
          <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}
