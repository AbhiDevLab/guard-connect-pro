import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Shield, MapPin, Bell, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50">
      {/* Mobile: Clean Android-style top bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-background/95 backdrop-blur-sm border-b border-border/30">
        <Link to="/" className="flex items-center gap-2">
          <img 
            src={logo} 
            alt="GetAGuards" 
            className="h-9 w-auto" 
          />
        </Link>
        <button
          className="p-2 text-foreground rounded-full hover:bg-secondary/50 transition-colors"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Desktop: Keep existing glass-card style */}
      <div className="hidden md:block px-4 py-4">
        <div className="container max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card px-6 py-3 flex items-center justify-between"
          >
            <Link to="/" className="flex items-center gap-2">
              <img 
                src={logo} 
                alt="GetAGuards" 
                className="h-10 w-auto animate-logo-glow" 
              />
            </Link>

            <div className="flex items-center gap-8">
              <NavLink href="#guards">Features</NavLink>
              <NavLink href="#how-it-works">How it Works</NavLink>
              <NavLink href="#pricing">Pricing</NavLink>
            </div>

            <div className="flex items-center gap-3">
              <Link to="/auth">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button variant="hero" size="sm">Get Started</Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Mobile Menu - Full screen glassmorphism overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="md:hidden fixed inset-0 z-40 bg-background/30 backdrop-blur-2xl"
          >
            {/* Header with logo and close */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/20">
              <Link to="/" className="flex items-center gap-2" onClick={() => setIsOpen(false)}>
                <img src={logo} alt="GetAGuards" className="h-9 w-auto" />
              </Link>
              <button
                className="p-2 text-foreground rounded-full hover:bg-secondary/50 transition-colors"
                onClick={() => setIsOpen(false)}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              className="px-4 pt-6 pb-5 h-full overflow-y-auto"
            >
              {/* Quick Feature Icons */}
              <div className="grid grid-cols-4 gap-3 mb-6 pb-6 border-b border-border/20">
                <MobileQuickAction icon={Shield} label="Guards" href="#guards" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={MapPin} label="Track" href="#tracking" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={Bell} label="Alerts" href="#alerts" onClick={() => setIsOpen(false)} />
                <MobileQuickAction icon={Phone} label="Contact" href="#contact" onClick={() => setIsOpen(false)} />
              </div>

              {/* Nav Links */}
              <div className="flex flex-col gap-1 mb-6">
                <MobileNavLink href="#guards" onClick={() => setIsOpen(false)}>Features</MobileNavLink>
                <MobileNavLink href="#how-it-works" onClick={() => setIsOpen(false)}>How it Works</MobileNavLink>
                <MobileNavLink href="#pricing" onClick={() => setIsOpen(false)}>Pricing</MobileNavLink>
              </div>

              {/* Auth Buttons */}
              <div className="flex gap-3">
                <Link to="/auth" onClick={() => setIsOpen(false)} className="flex-1">
                  <Button variant="ghost" className="w-full justify-center">Sign In</Button>
                </Link>
                <Link to="/auth" onClick={() => setIsOpen(false)} className="flex-1">
                  <Button variant="hero" className="w-full justify-center">Get Started</Button>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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