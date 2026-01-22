import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

// Root pages where back button should exit the app
const ROOT_PAGES = ['/', '/auth', '/client', '/guard'];

export function useAndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Only run on native platforms
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    const handleBackButton = App.addListener('backButton', ({ canGoBack }) => {
      const isRootPage = ROOT_PAGES.includes(location.pathname);

      if (isRootPage) {
        // On root pages, exit the app
        App.exitApp();
      } else if (canGoBack || window.history.length > 1) {
        // Navigate back in history
        navigate(-1);
      } else {
        // Fallback: exit app if no history
        App.exitApp();
      }
    });

    return () => {
      handleBackButton.then(listener => listener.remove());
    };
  }, [navigate, location.pathname]);
}
