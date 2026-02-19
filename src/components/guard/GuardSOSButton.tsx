import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, X, MapPin, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useGuardSOS } from '@/hooks/useGuardSOS';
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
    if (!guardId) {
      return;
    }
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

        {/* Dialogs */}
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
  }

  return (
    <>
      {/* Panic Button - Large circular design */}
      <div className={cn("relative flex items-center justify-center", className)}>
        {/* Outer ring pulse layers */}
        {activeSOS && (
          <>
            <motion.span
              className="absolute rounded-full bg-destructive/20"
              style={{ width: 180, height: 180 }}
              initial={{ opacity: 0.6, scale: 1 }}
              animate={{ opacity: 0, scale: 1.5 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.span
              className="absolute rounded-full bg-destructive/15"
              style={{ width: 180, height: 180 }}
              initial={{ opacity: 0.4, scale: 1 }}
              animate={{ opacity: 0, scale: 1.8 }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut", delay: 0.4 }}
            />
          </>
        )}
        {/* Outer decorative ring */}
        <div className="absolute rounded-full bg-destructive/15 border-2 border-destructive/30"
          style={{ width: 170, height: 170 }}
        />
        {/* Inner ring */}
        <div className="absolute rounded-full bg-destructive/10"
          style={{ width: 145, height: 145 }}
        />
        {/* Main button */}
        <motion.button
          onClick={handleSOSClick}
          disabled={sending || !!activeSOS || !guardId}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.93 }}
          className={cn(
            "relative flex flex-col items-center justify-center rounded-full z-10",
            "bg-destructive text-destructive-foreground font-bold",
            "shadow-2xl shadow-destructive/50",
            "transition-all duration-200",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          )}
          style={{ width: 120, height: 120 }}
        >
          {sending ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : (
            <>
              <AlertTriangle className="w-7 h-7 mb-1" />
              <span className="text-sm font-black tracking-wider leading-tight text-center">PANIC{'\n'}BUTTON</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog 
        open={showConfirmDialog} 
        onOpenChange={setShowConfirmDialog}
        onConfirm={handleConfirmSOS}
      />

      {/* Countdown Dialog */}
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
}

// Separate components for dialogs
function ConfirmDialog({ 
  open, 
  onOpenChange, 
  onConfirm 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void; 
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="w-6 h-6" />
            Guard Emergency Panic Button
          </DialogTitle>
          <DialogDescription className="text-base">
            This will:
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Send your live GPS location to admins</li>
              <li>Alert your assigned client immediately</li>
              <li>Notify all available supervisors</li>
              <li>Automatically call 911 after 10 seconds</li>
            </ul>
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-3 mt-4">
          <Button
            variant="destructive"
            size="lg"
            onClick={onConfirm}
            className="w-full text-lg font-bold"
          >
            <AlertTriangle className="w-5 h-5 mr-2" />
            Confirm Emergency
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full"
          >
            Cancel
          </Button>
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
                  ? `Calling 911 in ${countdown} seconds...`
                  : 'Initiating emergency call...'}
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
                  onClick={onCallNow}
                  className="w-full text-lg font-bold animate-pulse"
                >
                  <Phone className="w-5 h-5 mr-2" />
                  CALL 911 NOW
                </Button>
                
                <Button
                  variant="outline"
                  size="lg"
                  onClick={onCancel}
                  className="w-full"
                >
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
