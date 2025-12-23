import { ReactNode } from "react";
import { motion } from "framer-motion";
import { 
  Shield, 
  Home, 
  Calendar, 
  MapPin, 
  Bell, 
  MessageSquare, 
  Settings, 
  LogOut,
  User,
  FileText
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface DashboardLayoutProps {
  children: ReactNode;
  role: "client" | "guard" | "admin";
}

const navItems = {
  client: [
    { icon: Home, label: "Dashboard", path: "/client" },
    { icon: Calendar, label: "Book Guard", path: "/client/book" },
    { icon: MapPin, label: "Live Tracking", path: "/client/tracking" },
    { icon: FileText, label: "History", path: "/client/history" },
    { icon: Bell, label: "Alerts", path: "/client/alerts" },
    { icon: MessageSquare, label: "Chat", path: "/client/chat" },
  ],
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
  const { signOut } = useAuth();
  const items = navItems[role];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="fixed left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border p-4 flex flex-col"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 mb-8 px-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/25">
            <Shield className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">
            Get<span className="text-primary">A</span>Guards
          </span>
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
      <main className="flex-1 ml-64 p-8">
        {children}
      </main>
    </div>
  );
}