import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { SplashScreen } from "@/components/SplashScreen";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ClientDashboard from "./pages/ClientDashboard";
import GuardDashboard from "./pages/GuardDashboard";
import GuardProfile from "./pages/GuardProfile";
import BookGuard from "./pages/BookGuard";
import ServiceHistory from "./pages/ServiceHistory";
import AlertsPage from "./pages/AlertsPage";
import SupportChat from "./pages/SupportChat";
import LiveTracking from "./pages/LiveTracking";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Check if splash was already shown this session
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
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AnimatePresence mode="wait">
          {showSplash && <SplashScreen onComplete={handleSplashComplete} />}
        </AnimatePresence>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              
              {/* Client Routes */}
              <Route path="/client" element={<ProtectedRoute requiredRole="client"><ClientDashboard /></ProtectedRoute>} />
              <Route path="/client/book" element={<ProtectedRoute requiredRole="client"><BookGuard /></ProtectedRoute>} />
              <Route path="/client/tracking" element={<ProtectedRoute requiredRole="client"><LiveTracking /></ProtectedRoute>} />
              <Route path="/client/history" element={<ProtectedRoute requiredRole="client"><ServiceHistory /></ProtectedRoute>} />
              <Route path="/client/alerts" element={<ProtectedRoute requiredRole="client"><AlertsPage /></ProtectedRoute>} />
              <Route path="/client/chat" element={<ProtectedRoute requiredRole="client"><SupportChat /></ProtectedRoute>} />
              
              {/* Guard Routes */}
              <Route path="/guard" element={<ProtectedRoute requiredRole="guard"><GuardDashboard /></ProtectedRoute>} />
              <Route path="/guard/profile" element={<ProtectedRoute requiredRole="guard"><GuardProfile /></ProtectedRoute>} />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;