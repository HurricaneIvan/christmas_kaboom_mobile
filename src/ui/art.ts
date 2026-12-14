import Phaser from 'phaser';
import { FONT } from './theme';

/** Procedurally generated textures: particles + the North Pole backdrop. */

function softCircle(scene: Phaser.Scene, key: string, r: number, color: number, steps = 8) {
  const g = scene.make.graphics({}, false);
  for (let i = steps; i >= 1; i--) {
    g.fillStyle(color, (1 / steps) * 1.2);
    g.fillCircle(r, r, (r * i) / steps);
  }
  g.generateTexture(key, r * 2, r * 2);
  g.destroy();
}

export function generateParticleTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('p_spark')) return;
  const g = scene.make.graphics({}, false);

  // 4-point sparkle
  g.fillStyle(0xffffff, 1);
  g.fillPoints([
    new Phaser.Geom.Point(12, 0), new Phaser.Geom.Point(15, 9), new Phaser.Geom.Point(24, 12), new Phaser.Geom.Point(15, 15),
    new Phaser.Geom.Point(12, 24), new Phaser.Geom.Point(9, 15), new Phaser.Geom.Point(0, 12), new Phaser.Geom.Point(9, 9),
  ], true);
  g.generateTexture('p_spark', 24, 24);
  g.clear();

  g.fillStyle(0xffffff, 1).fillCircle(6, 6, 6);
  g.generateTexture('p_dot', 12, 12);
  g.clear();

  g.fillStyle(0x1a1a1f, 1).fillCircle(7, 7, 7);
  g.generateTexture('p_dust', 14, 14);
  g.clear();

  g.fillStyle(0xd6f3ff, 1).fillTriangle(0, 18, 7, 0, 14, 14);
  g.lineStyle(2, 0x6cc4f0, 1).strokeTriangle(0, 18, 7, 0, 14, 14);
  g.generateTexture('p_shard', 14, 18);
  g.clear();

  g.fillStyle(0x9a5b25, 1).fillRect(0, 0, 14, 6);
  g.fillStyle(0xd9954a, 1).fillRect(0, 0, 14, 2);
  g.generateTexture('p_chip', 14, 6);
  g.clear();

  // crack line used on the ice overlay
  g.destroy();

  softCircle(scene, 'p_flame', 18, 0xffa62b);
  softCircle(scene, 'p_smoke', 24, 0x8a8f9e);
  softCircle(scene, 'p_snow', 6, 0xffffff, 4);
  softCircle(scene, 'glow', 64, 0xffffff, 12);
}

export const FACTORY = { x: 150, chimneys: [{ x: 92, top: 0 }, { x: 196, top: 0 }] };

/** Draws the night-sky North Pole background into the 'bg' texture (once per size). */
export function generateBackground(scene: Phaser.Scene, W: number, H: number): void {
  const key = 'bg';
  if (scene.textures.exists(key)) return;
  const rt = scene.make.renderTexture({ width: W, height: H }, false);
  const g = scene.make.graphics({}, false);

  // Sky
  g.fillGradientStyle(0x070b26, 0x070b26, 0x2b3c8f, 0x2b3c8f, 1);
  g.fillRect(0, 0, W, H);
  // Aurora ribbon
  for (let i = 0; i < 40; i++) {
    g.fillStyle(i % 2 ? 0x3cf0b0 : 0x6c8cff, 0.03);
    g.fillEllipse(W * 0.5 + Math.sin(i * 0.4) * 120, H * 0.18 + i * 3, W * 1.2, 40);
  }
  // Stars
  const rnd = new Phaser.Math.RandomDataGenerator(['kaboom']);
  for (let i = 0; i < 140; i++) {
    g.fillStyle(0xffffff, rnd.realInRange(0.3, 1));
    g.fillCircle(rnd.between(0, W), rnd.between(0, H * 0.6), rnd.realInRange(0.8, 2.4));
  }
  // Moon
  for (let i = 6; i > 0; i--) { g.fillStyle(0xfff6c2, 0.05); g.fillCircle(W - 120, 170, 60 + i * 14); }
  g.fillStyle(0xfff6c2, 1).fillCircle(W - 120, 170, 56);
  g.fillStyle(0xe8dc9a, 1).fillCircle(W - 138, 156, 10).fillCircle(W - 100, 190, 7).fillCircle(W - 108, 150, 5);

  const horizon = H * 0.66;
  // Distant hills
  g.fillStyle(0x3d4f9a, 1);
  g.beginPath(); g.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, horizon - 40 - Math.sin(x / 90) * 30 - Math.sin(x / 37) * 8);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();

  // Skyline: little North Pole houses with glowing windows
  const houses = [[300, 90, 110], [400, 70, 140], [480, 100, 90], [560, 80, 160], [640, 110, 100]];
  for (const [x, w, h] of houses) {
    const base = horizon + 10;
    g.fillStyle(0x1c2557, 1).fillRect(x, base - h, w, h);
    g.fillStyle(0x1c2557, 1).fillTriangle(x - 10, base - h, x + w / 2, base - h - 50, x + w + 10, base - h);
    g.fillStyle(0xffffff, 1).fillTriangle(x - 10, base - h, x + w / 2, base - h - 50, x + w / 2, base - h - 36);
    g.fillStyle(0xeef6ff, 1).fillTriangle(x + w / 2, base - h - 50, x + w + 10, base - h, x + w / 2, base - h - 36);
    for (let wy = base - h + 20; wy < base - 25; wy += 38) {
      for (let wx = x + 14; wx < x + w - 24; wx += 34) {
        g.fillStyle(0xffd34d, 0.18).fillCircle(wx + 9, wy + 10, 20);
        g.fillStyle(0xffe08a, 1).fillRect(wx, wy, 18, 20);
      }
    }
  }
  // North Pole: striped pole + glowing star
  const px = 268, ptop = horizon - 210;
  for (let i = 0; i < 10; i++) { g.fillStyle(0xffd34d, 0.03); g.fillCircle(px, ptop - 10, 20 + i * 8); }
  for (let y = ptop; y < horizon + 10; y += 20) {
    g.fillStyle(((y - ptop) / 20) % 2 ? 0xffffff : 0xe53950, 1).fillRect(px - 8, y, 16, 20);
  }
  g.fillStyle(0xffd34d, 1).fillCircle(px, ptop - 10, 14);

  // Toy factory (left), slightly damaged
  const fx = 20, fw = 230, fh = 230, fb = horizon + 20;
  g.fillStyle(0x6b2a3a, 1).fillRect(fx, fb - fh, fw, fh);
  g.fillStyle(0x4d1d2a, 1);
  for (let y = fb - fh + 12; y < fb; y += 22) for (let x = fx + ((y / 22) % 2 ? 0 : 18); x < fx + fw; x += 36) g.fillRect(x, y, 30, 3);
  // saw-tooth roof with a blown-out gap
  g.fillStyle(0x4a1825, 1);
  for (let i = 0; i < 4; i++) if (i !== 2) g.fillTriangle(fx + i * 58, fb - fh, fx + i * 58 + 58, fb - fh, fx + i * 58 + 58, fb - fh - 40);
  g.fillStyle(0xff8a1f, 0.5).fillCircle(fx + 145, fb - fh + 4, 26);
  // chimneys
  const chimTop = fb - fh - 100;
  FACTORY.chimneys = [{ x: fx + 42, top: chimTop }, { x: fx + 196, top: chimTop + 30 }];
  for (const c of FACTORY.chimneys) {
    g.fillStyle(0x3a1220, 1).fillRect(c.x - 18, c.top, 36, fb - fh - c.top);
    g.fillStyle(0x2a0d16, 1).fillRect(c.x - 22, c.top - 6, 44, 14);
  }
  // glowing factory windows
  for (let i = 0; i < 4; i++) {
    g.fillStyle(0xffb21f, 0.2).fillCircle(fx + 36 + i * 52, fb - 120, 32);
    g.fillStyle(0xffcf5a, 1).fillRoundedRect(fx + 20 + i * 52, fb - 140, 32, 40, 6);
  }
  g.fillStyle(0x2a0d16, 1).fillRoundedRect(fx + 90, fb - 70, 50, 70, { tl: 24, tr: 24, bl: 0, br: 0 });

  // Mid-ground: rolling snowy hills with pine trees, filling the gap down to the ground
  const groundTop = H - 230;
  const midTop = horizon + 40;
  g.fillStyle(0x6f86c9, 1);
  g.beginPath(); g.moveTo(0, midTop + 30);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, midTop + 20 - Math.sin(x / 110 + 2) * 26);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();
  const pine = (x: number, base: number, s: number) => {
    g.fillStyle(0x4a2a12, 1).fillRect(x - 4 * s, base - 10 * s, 8 * s, 12 * s);
    for (let i = 0; i < 3; i++) {
      const y = base - 10 * s - i * 22 * s;
      g.fillStyle(0x1f5e45, 1).fillTriangle(x - (30 - i * 7) * s, y, x + (30 - i * 7) * s, y, x, y - 36 * s);
      g.fillStyle(0xffffff, 0.85).fillTriangle(x - (12 - i * 2) * s, y - 22 * s, x + (12 - i * 2) * s, y - 22 * s, x, y - 36 * s);
    }
  };
  const midSpan = groundTop - midTop;
  g.fillStyle(0x9fb3e6, 1);
  g.beginPath(); g.moveTo(0, midTop + midSpan * 0.45);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, midTop + midSpan * 0.45 - Math.sin(x / 80) * 22);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 85 + rnd.between(-15, 15);
    pine(x, midTop + midSpan * (i % 2 ? 0.42 : 0.5) + 30 - Math.sin(x / 110 + 2) * 20, rnd.realInRange(0.8, 1.2));
  }
  // twinkly fairy lights strung across the hills
  for (let x = 20; x < W; x += 28) {
    const y = midTop + midSpan * 0.75 + Math.sin(x / 60) * 12;
    const c = [0xff5470, 0xffd34d, 0x3cf0b0, 0x6c8cff][(x / 28) % 4 | 0];
    g.fillStyle(c, 0.25).fillCircle(x, y, 9);
    g.fillStyle(c, 1).fillCircle(x, y, 4);
  }

  // Snowy ground
  g.fillStyle(0xcfe3ff, 1);
  g.beginPath(); g.moveTo(0, groundTop);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, groundTop - Math.sin(x / 70) * 14 - Math.sin(x / 23) * 4);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();
  g.fillStyle(0xffffff, 1);
  g.beginPath(); g.moveTo(0, groundTop + 26);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, groundTop + 26 - Math.sin(x / 55 + 1) * 10);
  g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillPath();
  g.fillStyle(0xdde9ff, 1);
  for (let i = 0; i < 18; i++) g.fillEllipse(rnd.between(0, W), rnd.between(groundTop + 60, H), rnd.between(60, 140), 10);

  rt.draw(g);
  const sign = scene.make.text({ x: fx + fw / 2, y: fb - fh + 40, text: 'TOY FACTORY', style: { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#ffd34d', stroke: '#2a0d16', strokeThickness: 5 } }, false).setOrigin(0.5);
  rt.draw(sign);
  rt.saveTexture(key);
  g.destroy();
  sign.destroy();
}

/** Adds the backdrop, gentle snowfall and factory smoke to a scene. */
export function addBackground(scene: Phaser.Scene, opts: { smoke?: boolean; snow?: boolean } = {}): void {
  const { width: W, height: H } = scene.scale;
  scene.add.image(0, 0, 'bg').setOrigin(0).setDepth(-100);
  if (opts.smoke !== false) {
    for (const c of FACTORY.chimneys) {
      scene.add.particles(c.x, c.top - 6, 'p_smoke', {
        speedY: { min: -60, max: -30 }, speedX: { min: 5, max: 25 }, lifespan: 3500,
        scale: { start: 0.6, end: 2.2 }, alpha: { start: 0.5, end: 0 }, frequency: 260, tint: 0x9aa0b4,
      }).setDepth(-99);
    }
  }
  if (opts.snow !== false) {
    scene.add.particles(0, -20, 'p_snow', {
      x: { min: 0, max: W }, lifespan: (H / 40) * 1000, speedY: { min: 35, max: 90 }, speedX: { min: -25, max: 25 },
      scale: { min: 0.4, max: 1.3 }, alpha: { min: 0.5, max: 0.95 }, frequency: 90,
    }).setDepth(-50);
  }
}
