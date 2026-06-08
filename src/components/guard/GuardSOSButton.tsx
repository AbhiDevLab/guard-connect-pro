import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, X, MapPin, Loader2, Shield, PhoneOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useGuardSOS } from '@/hooks/useGuardSOS';
import { getCall911Enabled } from '@/lib/sosPreferences';
import { cn } from '@/lib/utils';

interface GuardSOSButtonProps {
  guardId: string | null;
  bookingId?: string;
  className?: string;
  variant?: 'default' | 'compact';
}

export function GuardSOSButton({ guardId, bookingId, className, variant = 'default' }: GuardSOSButtonProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showCountdownDialog, setShowCountdownDialog] = useState(false);

  const {
    startSOS,
    cancelSOS,
    callNow,
    sending,
    activeSOS,
    countdown,
    location,
    isTrackingLocation,
    COUNTDOWN_SECONDS,
  } = useGuardSOS(guardId, bookingId);

  // Play alarm sound during countdown
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.3;
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.15);
      return () => {
        oscillator.disconnect();
        gainNode.disconnect();
      };
    }
  }, [countdown]);

  useEffect(() => {
    if (activeSOS && countdown !== null) {
      setShowCountdownDialog(true);
      setShowConfirmDialog(false);
    } else if (!activeSOS) {
      setShowCountdownDialog(false);
    }
  }, [activeSOS, countdown]);

  const handleSOSClick = () => {
    if (!guardId) return;
    setShowConfirmDialog(true);
  };

  const handleConfirmSOS = async () => {
    setShowConfirmDialog(false);
    await startSOS();
  };

  const handleCancelSOS = async () => {
    await cancelSOS();
    setShowCountdownDialog(false);
  };

  const handleCallNow = () => callNow();

  const countdownProgress = countdown !== null
    ? ((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100
    : 0;

  // Shared dialogs for both variants
  const dialogs = (
    <>
      <ConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        onConfirm={handleConfirmSOS}
      />
      <CountdownDialog
        open={showCountdownDialog}
        countdown={countdown}
        countdownProgress={countdownProgress}
        location={location}
        isTrackingLocation={isTrackingLocation}
        onCancel={handleCancelSOS}
        onCallNow={handleCallNow}
      />
    </>
  );

  if (variant === 'compact') {
    return (
      <>
        <Button
          variant={activeSOS ? "outline" : "destructive"}
          size="lg"
          className={cn("gap-2", className)}
          onClick={activeSOS ? handleCancelSOS : handleSOSClick}
          disabled={sending || !guardId}
        >
          {sending ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
          {activeSOS ? 'Cancel Panic' : 'Panic Button'}
        </Button>
        {dialogs}
      </>
    );
  }

  // Full glowy variant (matches client SOSButton design)
  const btnSize = 140;
  const outerRing = 170;

  return (
    <>
      <div className={cn("relative flex items-center justify-center", className)}>
        {/* Ambient background glow - always visible */}
        <motion.div
          className="absolute rounded-full bg-destructive/20 blur-2xl"
          style={{ width: 180, height: 180 }}
          animate={{ opacity: [0.3, 0.6, 0.3], scale: [0.9, 1.05, 0.9] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Active SOS - aggressive outer pulses */}
        {activeSOS && (
          <>
            <motion.span
              className="absolute rounded-full bg-destructive/25 blur-lg"
              style={{ width: 200, height: 200 }}
              initial={{ opacity: 0.5, scale: 1 }}
              animate={{ opacity: 0, scale: 2 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.span
              className="absolute rounded-full bg-destructive/20 blur-md"
              style={{ width: 200, height: 200 }}
              initial={{ opacity: 0.4, scale: 1 }}
              animate={{ opacity: 0, scale: 2.4 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut", delay: 0.4 }}
            />
            <motion.span
              className="absolute rounded-full bg-destructive/15"
              style={{ width: 200, height: 200 }}
              initial={{ opacity: 0.3, scale: 1 }}
              animate={{ opacity: 0, scale: 2.8 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut", delay: 0.8 }}
            />
          </>
        )}

        {/* Idle breathing rings */}
        {!activeSOS && (
          <>
            <motion.span
              className="absolute rounded-full border border-destructive/30"
              style={{ width: 140, height: 140 }}
              animate={{ scale: [1, 1.12, 1], opacity: [0.5, 0.1, 0.5] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
              className="absolute rounded-full border border-destructive/20"
              style={{ width: 168, height: 168 }}
              animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.05, 0.3] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            />
          </>
        )}

        {/* Outer decorative ring */}
        <div
          className="absolute rounded-full border border-destructive/20 bg-destructive/5"
          style={{ width: outerRing, height: outerRing }}
        />

        {/* Main button */}
        <motion.button
          onClick={handleSOSClick}
          disabled={sending || !!activeSOS || !guardId}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.9 }}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-full z-10",
            "bg-destructive text-destructive-foreground font-bold",
            "shadow-[0_0_32px_8px_hsl(var(--destructive)/0.5)] ring-2 ring-destructive/40 ring-offset-2 ring-offset-background",
            "transition-all duration-200",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          )}
          style={{ width: btnSize, height: btnSize }}
        >
          {sending ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <>
              <AlertTriangle className="w-6 h-6 mb-1" />
              <span className="text-[10px] font-black tracking-widest leading-tight text-center uppercase">PANIC</span>
            </>
          )}
        </motion.button>
      </div>
      {dialogs}
    </>
  );
}

const call911Enabled = getCall911Enabled();

// Dialogs
function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm border-destructive/30 bg-card">
        <DialogHeader className="pb-1">
          <DialogTitle className="text-destructive flex items-center gap-2 text-xl">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            Guard Emergency Panic Button
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-xs text-muted-foreground mb-2">Tap to alert response team instantly</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">GPS Live</span>
              {call911Enabled ? (
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">911 Auto-Call</span>
              ) : (
                <span className="text-[9px] font-semibold bg-muted text-muted-foreground border border-border px-2 py-0.5 rounded-full uppercase tracking-wide">911 Disabled</span>
              )}
              <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">Alert Admins</span>
            </div>
          </div>

          {!call911Enabled && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-2">
              <PhoneOff className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-500 font-medium">
                Auto-call to 911 is not enabled. Calls will only be made to emergency contacts and smart siren alert.
              </p>
            </div>
          )}

          <div className="border-t border-border/50" />
          <p className="text-sm text-muted-foreground font-medium">This will:</p>
          <ul className="space-y-3">
            {[
              'Send your live GPS location to admins',
              'Alert your assigned client immediately',
              'Notify all available supervisors',
              ...(call911Enabled ? ['Automatically call 911 after 10 seconds'] : ['Notify emergency contacts and trigger smart siren alert']),
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-destructive shrink-0" />
                <span className="text-sm text-foreground leading-snug">{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              variant="destructive"
              size="lg"
              onClick={onConfirm}
              className="w-full text-base font-bold h-12 shadow-md shadow-destructive/30"
            >
              <AlertTriangle className="w-5 h-5 mr-2" />
              Confirm Emergency
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => onOpenChange(false)}
              className="w-full h-11"
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CountdownDialog({
  open,
  countdown,
  countdownProgress,
  location,
  isTrackingLocation,
  onCancel,
  onCallNow,
}: {
  open: boolean;
  countdown: number | null;
  countdownProgress: number;
  location: { lat: number; lng: number } | null;
  isTrackingLocation: boolean;
  onCancel: () => void;
  onCallNow: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <Dialog open={open} onOpenChange={() => {}}>
          <DialogContent
            className="sm:max-w-md border-destructive bg-destructive/5"
            onPointerDownOutside={(e) => e.preventDefault()}
            onEscapeKeyDown={(e) => e.preventDefault()}
          >
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center justify-center gap-2 text-2xl">
                <Shield className="w-8 h-8 animate-pulse" />
                PANIC BUTTON ACTIVE
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center py-6">
              <div className="relative w-32 h-32 mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="64" cy="64" r="58" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                  <motion.circle
                    cx="64" cy="64" r="58" fill="none"
                    stroke="hsl(var(--destructive))" strokeWidth="8"
                    strokeLinecap="round" strokeDasharray={364}
                    strokeDashoffset={364 - (countdownProgress / 100) * 364}
                    transition={{ duration: 0.5 }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.span
                    key={countdown}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-5xl font-bold text-destructive"
                  >
                    {countdown !== null ? countdown : '!'}
                  </motion.span>
                </div>
              </div>
              <p className="text-center text-muted-foreground mb-4">
                {countdown !== null
                  ? (call911Enabled ? `Calling 911 in ${countdown} seconds...` : `Notifying emergency contacts in ${countdown} seconds...`)
                  : (call911Enabled ? 'Initiating emergency call...' : 'Notifying emergency contacts...')}
              </p>
              {location && (
                <div className="flex items-center gap-2 text-sm text-success bg-success/10 px-3 py-2 rounded-full mb-4">
                  <MapPin className="w-4 h-4" />
                  <span>GPS: {location.lat.toFixed(6)}, {location.lng.toFixed(6)}</span>
                </div>
              )}
              {isTrackingLocation && !location && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Acquiring GPS location...</span>
                </div>
              )}
              <div className="flex flex-col gap-3 w-full">
                <Button variant="destructive" size="lg" onClick={onCallNow} className="w-full text-lg font-bold animate-pulse">
                  <Phone className="w-5 h-5 mr-2" />
                  {call911Enabled ? 'CALL 911 NOW' : 'NOTIFY NOW'}
                </Button>
                <Button variant="outline" size="lg" onClick={onCancel} className="w-full">
                  <X className="w-5 h-5 mr-2" />
                  Cancel Panic
                </Button>
              </div>
            </div>
            <p className="text-xs text-center text-muted-foreground">
              Your location is being shared with admins and clients
            </p>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
