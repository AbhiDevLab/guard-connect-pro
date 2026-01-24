import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

type ListenerHandle = { remove: () => void };

// Root pages where back button should exit the app
const ROOT_PAGES = ["/", "/auth", "/client", "/guard"];

function getCapacitorGlobal(): any {
  return (window as any)?.Capacitor;
}

function isNativePlatform(): boolean {
  const cap = getCapacitorGlobal();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === "function") return !!cap.isNativePlatform();
  if (typeof cap.getPlatform === "function") return cap.getPlatform() !== "web";
  // Best-effort fallback
  return !!cap.Plugins;
}

export function useAndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Web build: do nothing
    if (!isNativePlatform()) return;

    const cap = getCapacitorGlobal();
    const App = cap?.Plugins?.App;
    if (!App?.addListener || !App?.exitApp) return;

    let handle: ListenerHandle | null = null;
    let cancelled = false;

    (async () => {
      try {
        const listener = await App.addListener(
          "backButton",
          ({ canGoBack }: { canGoBack?: boolean } = {}) => {
            const isRootPage = ROOT_PAGES.includes(location.pathname);

            if (isRootPage) {
              App.exitApp();
              return;
            }

            if (canGoBack || window.history.length > 1) {
              navigate(-1);
              return;
            }

            // Fallback: if no history, exit
            App.exitApp();
          }
        );

        if (!cancelled) handle = listener;
      } catch {
        // Ignore: App plugin unavailable
      }
    })();

    return () => {
      cancelled = true;
      handle?.remove?.();
    };
  }, [location.pathname, navigate]);
}
