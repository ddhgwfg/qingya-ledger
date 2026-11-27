import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.qingya.ledger',
  appName: '青芽记账',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F5F8F7',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#F5F8F7',
  },
};

export default config;
