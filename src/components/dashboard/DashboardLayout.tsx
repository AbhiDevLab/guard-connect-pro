import { ReactNode, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Home, 
  Calendar, 
  MapPin, 
  Bell, 
  MessageSquare, 
  Settings, 
  LogOut,
  User,
  FileText,
  Menu,
  X,
  CreditCard,
  Receipt
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.png";

interface DashboardLayoutProps {
  children: ReactNode;
  role: "client" | "guard" | "admin";
}

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
}

const baseClientNav: NavItem[] = [
  { icon: Home, label: "Dashboard", path: "/client" },
  { icon: Calendar, label: "Book Guard", path: "/client/book" },
  { icon: MapPin, label: "Live Tracking", path: "/client/tracking" },
  { icon: FileText, label: "History", path: "/client/history" },
  { icon: Bell, label: "Alerts", path: "/client/alerts" },
  { icon: MessageSquare, label: "Support", path: "/client/chat" },
  { icon: CreditCard, label: "Subscription", path: "/subscription" },
  { icon: Receipt, label: "Billing", path: "/billing" },
];

const guardChatItem: NavItem = { icon: MessageSquare, label: "Guard Chat", path: "/client/messages" };

const navItems = {
  guard: [
    { icon: Home, label: "Dashboard", path: "/guard" },
    { icon: Calendar, label: "My Shifts", path: "/guard/shifts" },
    { icon: MapPin, label: "Patrol", path: "/guard/patrol" },
    { icon: Bell, label: "Incidents", path: "/guard/incidents" },
    { icon: MessageSquare, label: "Messages", path: "/guard/messages" },
  ],
  admin: [
    { icon: Home, label: "Dashboard", path: "/admin" },
    { icon: User, label: "Guards", path: "/admin/guards" },
    { icon: User, label: "Clients", path: "/admin/clients" },
    { icon: MapPin, label: "Live Monitor", path: "/admin/monitor" },
    { icon: Calendar, label: "Shifts", path: "/admin/shifts" },
    { icon: Bell, label: "Alerts", path: "/admin/alerts" },
    { icon: FileText, label: "Reports", path: "/admin/reports" },
  ],
};

const roleColors = {
  client: "primary",
  guard: "success",
  admin: "accent",
};

export function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hasActiveBookings, setHasActiveBookings] = useState(false);

  // Check if client has active bookings with assigned guards
  useEffect(() => {
    if (role !== 'client' || !user) return;
    const checkBookings = async () => {
      const { count } = await supabase
        .from('bookings')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', user.id)
        .not('guard_id', 'is', null)
        .in('status', ['confirmed', 'in_progress', 'awaiting_payment']);
      setHasActiveBookings((count || 0) > 0);
    };
    checkBookings();

    // Listen for booking changes
    const channel = supabase
      .channel('client-bookings-nav')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'bookings',
        filter: `client_id=eq.${user.id}`,
      }, () => checkBookings())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [role, user]);

  // Build nav items dynamically for client
  const items = role === 'client'
    ? hasActiveBookings
      ? [...baseClientNav.slice(0, 5), guardChatItem, ...baseClientNav.slice(5)]
      : baseClientNav
    : navItems[role];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-sidebar border-b border-sidebar-border px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="GetAGuards" className="h-8 w-auto" />
        </Link>
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-2 text-sidebar-foreground hover:bg-sidebar-accent rounded-lg transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-40"
              onClick={closeMobileMenu}
            />
            
            {/* Mobile Menu */}
            <motion.aside
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-72 bg-sidebar border-r border-sidebar-border p-4 flex flex-col z-50 overflow-y-auto"
            >
              {/* Logo */}
              <div className="flex items-center justify-between mb-6">
                <Link to="/" className="flex items-center gap-2" onClick={closeMobileMenu}>
                  <img src={logo} alt="GetAGuards" className="h-10 w-auto" />
                </Link>
                <button
                  onClick={closeMobileMenu}
                  className="p-2 text-sidebar-foreground hover:bg-sidebar-accent rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Role Badge */}
              <div className={cn(
                "px-3 py-2 rounded-lg text-sm font-medium mb-6 capitalize",
                role === "client" && "bg-primary/10 text-primary",
                role === "guard" && "bg-success/10 text-success",
                role === "admin" && "bg-accent/10 text-accent",
              )}>
                {role} Portal
              </div>

              {/* Nav Items */}
              <nav className="flex-1 space-y-1">
                {items.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={closeMobileMenu}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Bottom Actions */}
              <div className="pt-4 border-t border-sidebar-border space-y-1">
                <Link
                  to="/settings"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all"
                >
                  <Settings className="w-5 h-5" />
                  Settings
                </Link>
                <button
                  onClick={() => {
                    closeMobileMenu();
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-all"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <motion.aside
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border p-4 flex-col"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 mb-8 px-2">
          <img src={logo} alt="GetAGuards" className="h-10 w-auto" />
        </Link>

        {/* Role Badge */}
        <div className={cn(
          "px-3 py-2 rounded-lg text-sm font-medium mb-6 capitalize",
          role === "client" && "bg-primary/10 text-primary",
          role === "guard" && "bg-success/10 text-success",
          role === "admin" && "bg-accent/10 text-accent",
        )}>
          {role} Portal
        </div>

        {/* Nav Items */}
        <nav className="flex-1 space-y-1">
          {items.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="pt-4 border-t border-sidebar-border space-y-1">
          <Link
            to="/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all"
          >
            <Settings className="w-5 h-5" />
            Settings
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-all"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 pt-24 lg:pt-0 p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}