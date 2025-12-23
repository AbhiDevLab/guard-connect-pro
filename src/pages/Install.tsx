import { motion } from "framer-motion";
import { Download, Smartphone, CheckCircle, Share, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/logo.png";

const Install = () => {
  const { isInstallable, isInstalled, installApp } = usePWAInstall();
  const navigate = useNavigate();

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isAndroid = /Android/.test(navigator.userAgent);

  const handleInstall = async () => {
    const success = await installApp();
    if (success) {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center space-y-8"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 }}
          className="flex justify-center"
        >
          <img src={logo} alt="GetAGuards" className="w-32 h-32 object-contain" />
        </motion.div>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Install GetAGuards</h1>
          <p className="text-muted-foreground">
            Install our app for the best experience with offline access and quick launch.
          </p>
        </div>

        {/* Status */}
        {isInstalled ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-primary/10 border border-primary/20 rounded-xl p-6 space-y-4"
          >
            <CheckCircle className="w-16 h-16 text-primary mx-auto" />
            <h2 className="text-xl font-semibold text-foreground">Already Installed!</h2>
            <p className="text-muted-foreground">
              GetAGuards is installed on your device. Open it from your home screen.
            </p>
            <Button onClick={() => navigate('/')} className="w-full">
              Open App
            </Button>
          </motion.div>
        ) : isInstallable ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <Button
              onClick={handleInstall}
              size="lg"
              className="w-full h-14 text-lg gap-3"
            >
              <Download className="w-6 h-6" />
              Install App
            </Button>
            <p className="text-sm text-muted-foreground">
              Free • No app store needed • Works offline
            </p>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {isIOS ? (
              <div className="bg-card border border-border rounded-xl p-6 space-y-4 text-left">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <Smartphone className="w-5 h-5" />
                  Install on iPhone/iPad
                </h3>
                <ol className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">1</span>
                    <span>Tap the <Share className="w-4 h-4 inline mx-1" /> Share button in Safari</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">2</span>
                    <span>Scroll down and tap <strong>"Add to Home Screen"</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">3</span>
                    <span>Tap <strong>"Add"</strong> to install</span>
                  </li>
                </ol>
              </div>
            ) : isAndroid ? (
              <div className="bg-card border border-border rounded-xl p-6 space-y-4 text-left">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <Smartphone className="w-5 h-5" />
                  Install on Android
                </h3>
                <ol className="space-y-3 text-muted-foreground">
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">1</span>
                    <span>Tap the <strong>menu (⋮)</strong> in your browser</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">2</span>
                    <span>Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong></span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium shrink-0">3</span>
                    <span>Tap <strong>"Install"</strong> to confirm</span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-xl p-6 space-y-4">
                <Smartphone className="w-12 h-12 text-primary mx-auto" />
                <p className="text-muted-foreground">
                  Open this page on your mobile device to install the app.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Features */}
        <div className="grid grid-cols-3 gap-4 pt-4">
          {[
            { icon: "⚡", label: "Fast" },
            { icon: "📴", label: "Offline" },
            { icon: "🔔", label: "Notifications" },
          ].map((feature) => (
            <div key={feature.label} className="text-center">
              <div className="text-2xl mb-1">{feature.icon}</div>
              <div className="text-xs text-muted-foreground">{feature.label}</div>
            </div>
          ))}
        </div>

        {/* Skip */}
        <Button variant="ghost" onClick={() => navigate('/')} className="text-muted-foreground">
          Continue in browser
        </Button>
      </motion.div>
    </div>
  );
};

export default Install;
