import { useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// Root pages where back button should exit the app
const ROOT_PAGES = ['/', '/auth', '/client', '/guard'];

export function useAndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();

  const setupBackButtonListener = useCallback(async () => {
    try {
      // Dynamically import Capacitor to avoid build issues
      const { Capacitor } = await import('@capacitor/core');
      
      // Only run on native platforms
      if (!Capacitor.isNativePlatform()) {
        return null;
      }

      const { App } = await import('@capacitor/app');

      const listener = await App.addListener('backButton', ({ canGoBack }) => {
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

      return listener;
    } catch (error) {
      // Capacitor not available (web build)
      console.log('Capacitor not available, skipping back button listener');
      return null;
    }
  }, [navigate, location.pathname]);

  useEffect(() => {
    let listenerHandle: { remove: () => void } | null = null;

    setupBackButtonListener().then(listener => {
      listenerHandle = listener;
    });

    return () => {
      if (listenerHandle) {
        listenerHandle.remove();
      }
    };
  }, [setupBackButtonListener]);
}
