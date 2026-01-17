import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Shield, MapPin, Bell, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-4 py-4">
      <div className="container max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card px-6 py-3 flex items-center justify-between"
        >
          {/* Logo with glow */}
          <Link to="/" className="flex items-center gap-2">
            <img 
              src={logo} 
              alt="GetAGuards" 
              className="h-10 w-auto animate-logo-glow" 
            />
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <NavLink href="#features">Features</NavLink>
            <NavLink href="#how-it-works">How it Works</NavLink>
            <NavLink href="#pricing">Pricing</NavLink>
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/auth">
              <Button variant="hero" size="sm">Get Started</Button>
            </Link>
          </div>

          {/* Mobile: Quick Actions + Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            {/* Quick action buttons for mobile */}
            <Link to="/auth">
              <Button 
                variant="hero" 
                size="sm" 
                className="text-xs px-3 py-1 h-8"
              >
                Get Started
              </Button>
            </Link>
            <button
              className="p-2 text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </motion.div>

        {/* Mobile Menu - Enhanced */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="md:hidden mt-2 glass-card-elevated p-5 overflow-hidden"
            >
              {/* Quick Feature Icons */}
              <div className="grid grid-cols-4 gap-3 mb-5 pb-5 border-b border-border/50">
                <MobileQuickAction icon={Shield} label="Guards" href="#features" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={MapPin} label="Track" href="#features" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={Bell} label="Alerts" href="#features" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={Phone} label="Contact" href="/contact" onClick={() => setIsOpen(false)} isLink />
              </div>

              {/* Nav Links */}
              <div className="flex flex-col gap-1 mb-5">
                <MobileNavLink href="#features" onClick={() => setIsOpen(false)}>Features</MobileNavLink>
                <MobileNavLink href="#how-it-works" onClick={() => setIsOpen(false)}>How it Works</MobileNavLink>
                <MobileNavLink href="#pricing" onClick={() => setIsOpen(false)}>Pricing</MobileNavLink>
              </div>

              {/* Auth Buttons */}
              <div className="flex flex-col gap-2">
                <Link to="/auth" onClick={() => setIsOpen(false)}>
                  <Button variant="ghost" className="w-full justify-center">Sign In</Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="text-muted-foreground hover:text-foreground transition-colors font-medium"
    >
      {children}
    </a>
  );
}

function MobileNavLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="flex items-center px-4 py-3 rounded-lg text-foreground hover:bg-secondary/50 transition-colors font-medium"
    >
      {children}
    </a>
  );
}

function MobileQuickAction({ 
  icon: Icon, 
  label, 
  href, 
  onClick,
  isLink = false
}: { 
  icon: React.ElementType; 
  label: string; 
  href: string;
  onClick?: () => void;
  isLink?: boolean;
}) {
  const content = (
    <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors cursor-pointer">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );

  if (isLink) {
    return (
      <Link to={href} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <a href={href} onClick={onClick}>
      {content}
    </a>
  );
}