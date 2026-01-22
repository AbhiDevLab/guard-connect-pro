import { useState, useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { SplashScreen } from "@/components/SplashScreen";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { PageLoader } from "@/components/PageLoader";
import { AndroidBackHandler } from "@/components/AndroidBackHandler";

// Eagerly load critical pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";

// Lazy load client pages
const ClientDashboard = lazy(() => import("./pages/ClientDashboard"));
const BookGuard = lazy(() => import("./pages/BookGuard"));
const BrowseGuards = lazy(() => import("./pages/BrowseGuards"));
const LiveTracking = lazy(() => import("./pages/LiveTracking"));
const ServiceHistory = lazy(() => import("./pages/ServiceHistory"));
const AlertsPage = lazy(() => import("./pages/AlertsPage"));
const SupportChat = lazy(() => import("./pages/SupportChat"));
const Settings = lazy(() => import("./pages/Settings"));
const Subscription = lazy(() => import("./pages/Subscription"));
const BillingHistory = lazy(() => import("./pages/BillingHistory"));

// Lazy load guard pages
const GuardDashboard = lazy(() => import("./pages/GuardDashboard"));
const GuardProfile = lazy(() => import("./pages/GuardProfile"));
const GuardShifts = lazy(() => import("./pages/GuardShifts"));
const GuardPatrol = lazy(() => import("./pages/GuardPatrol"));
const GuardIncidents = lazy(() => import("./pages/GuardIncidents"));
const GuardMessages = lazy(() => import("./pages/GuardMessages"));

// Lazy load admin pages
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminGuards = lazy(() => import("./pages/AdminGuards"));
const AdminClients = lazy(() => import("./pages/AdminClients"));
const AdminMonitor = lazy(() => import("./pages/AdminMonitor"));
const AdminShifts = lazy(() => import("./pages/AdminShifts"));
const AdminAlerts = lazy(() => import("./pages/AdminAlerts"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const AdminReports = lazy(() => import("./pages/AdminReports"));
const AdminAnomalies = lazy(() => import("./pages/AdminAnomalies"));

// Lazy load utility pages
const Install = lazy(() => import("./pages/Install"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Lazy load legal/public pages
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const Contact = lazy(() => import("./pages/Contact"));

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const splashShown = sessionStorage.getItem("splashShown");
    if (splashShown) {
      setShowSplash(false);
    }
  }, []);

  const handleSplashComplete = () => {
    sessionStorage.setItem("splashShown", "true");
    setShowSplash(false);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <PWAInstallPrompt />
          <AnimatePresence mode="wait">
            {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
          </AnimatePresence>
          <BrowserRouter>
            <AndroidBackHandler />
            <AuthProvider>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/install" element={<Install />} />
                  <Route path="/auth" element={<Auth />} />
                  
                  {/* Client Routes */}
                  <Route path="/client" element={<ProtectedRoute requiredRole="client"><ClientDashboard /></ProtectedRoute>} />
                  <Route path="/client/book" element={<ProtectedRoute requiredRole="client"><BookGuard /></ProtectedRoute>} />
                  <Route path="/client/browse" element={<ProtectedRoute requiredRole="client"><BrowseGuards /></ProtectedRoute>} />
                  <Route path="/client/tracking" element={<ProtectedRoute requiredRole="client"><LiveTracking /></ProtectedRoute>} />
                  <Route path="/client/history" element={<ProtectedRoute requiredRole="client"><ServiceHistory /></ProtectedRoute>} />
                  <Route path="/client/alerts" element={<ProtectedRoute requiredRole="client"><AlertsPage /></ProtectedRoute>} />
                  <Route path="/client/chat" element={<ProtectedRoute requiredRole="client"><SupportChat /></ProtectedRoute>} />
                  
                  {/* Settings Route - accessible by all roles */}
                  <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                  <Route path="/subscription" element={<ProtectedRoute requiredRole="client"><Subscription /></ProtectedRoute>} />
                  <Route path="/billing" element={<ProtectedRoute requiredRole="client"><BillingHistory /></ProtectedRoute>} />
                  
                  {/* Guard Routes */}
                  <Route path="/guard" element={<ProtectedRoute requiredRole="guard"><GuardDashboard /></ProtectedRoute>} />
                  <Route path="/guard/profile" element={<ProtectedRoute requiredRole="guard"><GuardProfile /></ProtectedRoute>} />
                  <Route path="/guard/shifts" element={<ProtectedRoute requiredRole="guard"><GuardShifts /></ProtectedRoute>} />
                  <Route path="/guard/patrol" element={<ProtectedRoute requiredRole="guard"><GuardPatrol /></ProtectedRoute>} />
                  <Route path="/guard/incidents" element={<ProtectedRoute requiredRole="guard"><GuardIncidents /></ProtectedRoute>} />
                  <Route path="/guard/messages" element={<ProtectedRoute requiredRole="guard"><GuardMessages /></ProtectedRoute>} />
                  
                  {/* Admin Routes */}
                  <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
                  <Route path="/admin/guards" element={<ProtectedRoute requiredRole="admin"><AdminGuards /></ProtectedRoute>} />
                  <Route path="/admin/clients" element={<ProtectedRoute requiredRole="admin"><AdminClients /></ProtectedRoute>} />
                  <Route path="/admin/monitor" element={<ProtectedRoute requiredRole="admin"><AdminMonitor /></ProtectedRoute>} />
                  <Route path="/admin/shifts" element={<ProtectedRoute requiredRole="admin"><AdminShifts /></ProtectedRoute>} />
                  <Route path="/admin/alerts" element={<ProtectedRoute requiredRole="admin"><AdminAlerts /></ProtectedRoute>} />
                  <Route path="/admin/analytics" element={<ProtectedRoute requiredRole="admin"><AdminAnalytics /></ProtectedRoute>} />
                  <Route path="/admin/reports" element={<ProtectedRoute requiredRole="admin"><AdminReports /></ProtectedRoute>} />
                  <Route path="/admin/anomalies" element={<ProtectedRoute requiredRole="admin"><AdminAnomalies /></ProtectedRoute>} />
                  
                  {/* Public/Legal Pages */}
                  <Route path="/privacy" element={<PrivacyPolicy />} />
                  <Route path="/terms" element={<TermsOfService />} />
                  <Route path="/cookies" element={<CookiePolicy />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Auth />} />
                  
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
