/** Sprite URLs keyed by file name (= item id), e.g. SPRITE_URLS.gift_box. One SVG per item. */
const modules = import.meta.glob('./sprites/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export const SPRITE_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(modules).map(([path, url]) => [path.split('/').pop()!.replace('.svg', ''), url]),
);
