import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bbxcounter.app',
  appName: 'BBX Counter',
  webDir: 'dist',
  android: { allowMixedContent: false },
  plugins: {
    CapacitorHttp: { enabled: true },
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
