import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ClientDashboard from "./pages/ClientDashboard";
import GuardDashboard from "./pages/GuardDashboard";
import BookGuard from "./pages/BookGuard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            
            {/* Client Routes - Protected */}
            <Route path="/client" element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            } />
            <Route path="/client/book" element={
              <ProtectedRoute requiredRole="client">
                <BookGuard />
              </ProtectedRoute>
            } />
            <Route path="/client/tracking" element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            } />
            <Route path="/client/history" element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            } />
            <Route path="/client/alerts" element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            } />
            <Route path="/client/chat" element={
              <ProtectedRoute requiredRole="client">
                <ClientDashboard />
              </ProtectedRoute>
            } />
            
            {/* Guard Routes - Protected */}
            <Route path="/guard" element={
              <ProtectedRoute requiredRole="guard">
                <GuardDashboard />
              </ProtectedRoute>
            } />
            <Route path="/guard/shifts" element={
              <ProtectedRoute requiredRole="guard">
                <GuardDashboard />
              </ProtectedRoute>
            } />
            <Route path="/guard/patrol" element={
              <ProtectedRoute requiredRole="guard">
                <GuardDashboard />
              </ProtectedRoute>
            } />
            <Route path="/guard/incidents" element={
              <ProtectedRoute requiredRole="guard">
                <GuardDashboard />
              </ProtectedRoute>
            } />
            <Route path="/guard/messages" element={
              <ProtectedRoute requiredRole="guard">
                <GuardDashboard />
              </ProtectedRoute>
            } />
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;