import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, X, MapPin, Loader2, PhoneOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useClientSOS } from '@/hooks/useClientSOS';
import { getCall911Enabled } from '@/lib/sosPreferences';
import { cn } from '@/lib/utils';

interface SOSButtonProps {
  bookingId?: string;
  className?: string;
  size?: 'default' | 'lg';
}

export function SOSButton({ bookingId, className, size = 'default' }: SOSButtonProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showCountdownDialog, setShowCountdownDialog] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
  } = useClientSOS(bookingId);

  // Play alarm sound during countdown
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      // Create beep sound using Web Audio API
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

  // Show countdown dialog when SOS is active
  useEffect(() => {
    if (activeSOS && countdown !== null) {
      setShowCountdownDialog(true);
      setShowConfirmDialog(false);
    } else if (!activeSOS) {
      setShowCountdownDialog(false);
    }
  }, [activeSOS, countdown]);

  const handleSOSClick = () => {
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

  const handleCallNow = () => {
    callNow();
  };

  const countdownProgress = countdown !== null 
    ? ((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100 
    : 0;

  const isLg = size === 'lg';
  const btnSize = isLg ? 140 : 90;
  const outerRing = isLg ? 170 : 110;
  const pulseRing = isLg ? 184 : 120;
  const activeRing = isLg ? 210 : 140;

  return (
    <>
      {/* Panic Button */}
      <div className={cn("relative flex items-center justify-center", className)}>

        {/* Ambient background glow - always visible */}
        <motion.div
          className="absolute rounded-full bg-destructive/20 blur-2xl"
          style={{ width: 180, height: 180 }}
          animate={{ opacity: [0.3, 0.6, 0.3], scale: [0.9, 1.05, 0.9] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Active SOS - extra aggressive outer pulses */}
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

        {/* Idle glow ring 1 - slow breathing */}
        {!activeSOS && (
          <>
            <motion.span
              className="absolute rounded-full border border-destructive/30"
              style={{ width: isLg ? 140 : 108 , height: isLg ? 140 : 108 }}
              animate={{ scale: [1, 1.12, 1], opacity: [0.5, 0.1, 0.5] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.span
              className="absolute rounded-full border border-destructive/20"
              style={{ width: isLg ? 168 : 132, height: isLg ? 168 : 132 }}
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
          disabled={sending || !!activeSOS}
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
            <Loader2 className={cn("animate-spin", isLg ? "w-7 h-7" : "w-5 h-5")} />
          ) : (
            <>
              <AlertTriangle className={cn(isLg ? "w-7 h-7 mb-1" : "w-5 h-5 mb-0.5")} />
              <span className={cn("font-black tracking-widest leading-tight text-center uppercase", isLg ? "text-[11px]" : "text-[9px]")}>PANIC</span>
            </>
          )}
        </motion.button>
      </div>


      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-sm border-destructive/30 bg-card">
          <DialogHeader className="pb-1">
            <DialogTitle className="text-destructive flex items-center gap-2 text-xl">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              Emergency Panic Button
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Subtitle & badges */}
            <div>
              <p className="text-xs text-muted-foreground mb-2">Tap to alert response team instantly</p>
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">GPS Live</span>
                {getCall911Enabled() ? (
                  <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">911 Auto-Call</span>
                ) : (
                  <span className="text-[9px] font-semibold bg-muted text-muted-foreground border border-border px-2 py-0.5 rounded-full uppercase tracking-wide">911 Disabled</span>
                )}
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 rounded-full uppercase tracking-wide">24/7 Alerts</span>
              </div>
            </div>

            {!getCall911Enabled() && (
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
                'Send your live GPS location to our response team',
                'Alert all available administrators',
                ...(getCall911Enabled() ? ['Automatically call 911 after 10 seconds'] : ['Notify emergency contacts and trigger smart siren alert']),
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
                onClick={handleConfirmSOS}
                className="w-full text-base font-bold h-12 shadow-md shadow-destructive/30"
              >
                <AlertTriangle className="w-5 h-5 mr-2" />
                Confirm Emergency
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setShowConfirmDialog(false)}
                className="w-full h-11"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Countdown Dialog */}
      <AnimatePresence>
        {showCountdownDialog && (
          <Dialog open={showCountdownDialog} onOpenChange={() => {}}>
            <DialogContent 
              className="sm:max-w-md border-destructive bg-destructive/5"
              onPointerDownOutside={(e) => e.preventDefault()}
              onEscapeKeyDown={(e) => e.preventDefault()}
            >
              <DialogHeader>
                <DialogTitle className="text-destructive flex items-center justify-center gap-2 text-2xl">
                  <AlertTriangle className="w-8 h-8 animate-pulse" />
                  PANIC BUTTON ACTIVE
                </DialogTitle>
              </DialogHeader>

              <div className="flex flex-col items-center py-6">
                {/* Countdown Circle */}
                <div className="relative w-32 h-32 mb-6">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="58"
                      fill="none"
                      stroke="hsl(var(--muted))"
                      strokeWidth="8"
                    />
                    <motion.circle
                      cx="64"
                      cy="64"
                      r="58"
                      fill="none"
                      stroke="hsl(var(--destructive))"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={364}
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
                    ? (getCall911Enabled() ? `Calling 911 in ${countdown} seconds...` : `Notifying emergency contacts in ${countdown} seconds...`)
                    : (getCall911Enabled() ? 'Initiating emergency call...' : 'Notifying emergency contacts...')}
                </p>

                {/* Location Status */}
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

                {/* Action Buttons */}
                <div className="flex flex-col gap-3 w-full">
                  <Button
                    variant="destructive"
                    size="lg"
                    onClick={handleCallNow}
                    className="w-full text-lg font-bold animate-pulse"
                  >
                    <Phone className="w-5 h-5 mr-2" />
                    {getCall911Enabled() ? 'CALL 911 NOW' : 'NOTIFY NOW'}
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleCancelSOS}
                    className="w-full"
                  >
                    <X className="w-5 h-5 mr-2" />
                    Cancel Panic
                  </Button>
                </div>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Your location is being shared with emergency responders
              </p>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}
