import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.christmaskaboom',
  appName: 'Christmas Kaboom',
  webDir: 'dist',
  backgroundColor: '#0b1033',
  ios: { contentInset: 'never' },
  android: { backgroundColor: '#0b1033' },
};

export default config;
