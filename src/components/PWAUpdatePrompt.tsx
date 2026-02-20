import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRegisterSW } from "virtual:pwa-register/react";

export function PWAUpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // Poll every 60s for a new service worker in PWA installs
      if (r) {
        setInterval(() => r.update(), 60 * 1000);
      }
    },
  });

  const [dismissed, setDismissed] = useState(false);

  // Auto-update without prompting – reload as soon as SW is ready
  useEffect(() => {
    if (needRefresh) {
      updateServiceWorker(true);
    }
  }, [needRefresh, updateServiceWorker]);

  // Fallback banner (shown only if auto-update didn't fire within 3 s)
  const [showBanner, setShowBanner] = useState(false);
  useEffect(() => {
    if (!needRefresh) return;
    const t = setTimeout(() => setShowBanner(true), 3000);
    return () => clearTimeout(t);
  }, [needRefresh]);

  if (!showBanner || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -80 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -80 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100%-2rem)] max-w-sm"
      >
        <div className="bg-card border border-primary/30 rounded-xl p-4 shadow-2xl flex items-center gap-3">
          <RefreshCw className="w-5 h-5 text-primary shrink-0 animate-spin" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">New version available</p>
            <p className="text-xs text-muted-foreground">Tap update to get the latest changes.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="h-8 text-xs" onClick={() => updateServiceWorker(true)}>
              Update
            </Button>
            <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setDismissed(true)}>
              Later
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
