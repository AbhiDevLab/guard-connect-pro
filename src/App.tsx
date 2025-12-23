import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import ClientDashboard from "./pages/ClientDashboard";
import GuardDashboard from "./pages/GuardDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import BookGuard from "./pages/BookGuard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          
          {/* Client Routes */}
          <Route path="/client" element={<ClientDashboard />} />
          <Route path="/client/book" element={<BookGuard />} />
          <Route path="/client/tracking" element={<ClientDashboard />} />
          <Route path="/client/history" element={<ClientDashboard />} />
          <Route path="/client/alerts" element={<ClientDashboard />} />
          <Route path="/client/chat" element={<ClientDashboard />} />
          
          {/* Guard Routes */}
          <Route path="/guard" element={<GuardDashboard />} />
          <Route path="/guard/shifts" element={<GuardDashboard />} />
          <Route path="/guard/patrol" element={<GuardDashboard />} />
          <Route path="/guard/incidents" element={<GuardDashboard />} />
          <Route path="/guard/messages" element={<GuardDashboard />} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/guards" element={<AdminDashboard />} />
          <Route path="/admin/clients" element={<AdminDashboard />} />
          <Route path="/admin/monitor" element={<AdminDashboard />} />
          <Route path="/admin/shifts" element={<AdminDashboard />} />
          <Route path="/admin/alerts" element={<AdminDashboard />} />
          <Route path="/admin/reports" element={<AdminDashboard />} />
          
          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
