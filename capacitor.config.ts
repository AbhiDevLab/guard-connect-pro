import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.getaguards.app',
  appName: 'GetAGuards',
  webDir: 'dist',

  /**
   * IMPORTANT:
   * - Do NOT hardcode the Lovable preview URL here for production APKs.
   * - If you want live-reload on device, set CAPACITOR_SERVER_URL in your shell.
   */
  ...(process.env.CAPACITOR_SERVER_URL
    ? {
        server: {
          url: process.env.CAPACITOR_SERVER_URL,
          cleartext: true,
        },
      }
    : {}),
};

export default config;