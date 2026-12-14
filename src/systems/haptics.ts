import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { saveManager } from './SaveManager';

/** Thin wrapper over Capacitor Haptics (falls back to navigator.vibrate on the web). */
function run(fn: () => Promise<void>): void {
  if (!saveManager.settings.vibration) return;
  fn().catch(() => {
    /* not supported on this device */
  });
}

export const haptics = {
  light: () => run(() => Haptics.impact({ style: ImpactStyle.Light })),
  negative: () => run(() => Haptics.impact({ style: ImpactStyle.Medium })),
  freeze: () => run(() => Haptics.notification({ type: NotificationType.Warning })),
  bomb: () =>
    run(async () => {
      await Haptics.impact({ style: ImpactStyle.Heavy });
      await Haptics.vibrate({ duration: 400 });
    }),
};
