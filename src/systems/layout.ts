import { GAME_CONFIG } from '../data/gameConfig';

/** Game size and safe-area insets in game units. Computed once at startup (portrait-locked). */
export const layout = {
  width: GAME_CONFIG.width as number,
  height: GAME_CONFIG.defaultDesktopHeight as number,
  safeTop: 0,
  safeBottom: 0,
  safeLeft: 0,
  safeRight: 0,
};

export function computeLayout(): void {
  const vw = window.innerWidth || 390;
  const vh = window.innerHeight || 844;
  const aspect = vh / vw;
  const { width, minHeight, maxHeight, defaultDesktopHeight } = GAME_CONFIG;
  // Landscape desktop windows get a standard portrait playfield (letterboxed).
  const h = aspect < 1.2 ? defaultDesktopHeight : Math.round(width * aspect);
  layout.width = width;
  layout.height = Math.min(maxHeight, Math.max(minHeight, h));

  // Scale CSS-pixel safe-area insets into game units.
  const probe = document.getElementById('safe-area-probe');
  if (probe) {
    const cs = getComputedStyle(probe);
    const scale = Math.max(layout.width / vw, layout.height / vh);
    layout.safeTop = (parseFloat(cs.paddingTop) || 0) * scale;
    layout.safeBottom = (parseFloat(cs.paddingBottom) || 0) * scale;
    layout.safeLeft = (parseFloat(cs.paddingLeft) || 0) * scale;
    layout.safeRight = (parseFloat(cs.paddingRight) || 0) * scale;
  }
}
