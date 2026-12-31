/** Persists progress and settings in localStorage (works the same inside Capacitor's WebView). */

export interface Settings {
  music: boolean;
  sfx: boolean;
  vibration: boolean;
}

export interface SaveData {
  version: 1;
  /** Highest level the player may start. */
  highestLevel: number;
  /** Highest challenge level the player may start. */
  highestChallengeLevel: number;
  /** Best final score in a single level. */
  highScore: number;
  bestScores: Record<number, number>;
  stars: Record<number, number>;
  storySeen: boolean;
  settings: Settings;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = 'christmas-kaboom-save-v1';

export function defaultSave(): SaveData {
  return {
    version: 1,
    highestLevel: 1,
    highestChallengeLevel: 1,
    highScore: 0,
    bestScores: {},
    stars: {},
    storySeen: false,
    settings: { music: true, sfx: true, vibration: true },
  };
}

class MemoryStorage implements KeyValueStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

function pickStorage(): KeyValueStorage {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__kaboom_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    /* private mode etc. */
  }
  return new MemoryStorage();
}

export interface LevelResult {
  level: number;
  completed: boolean;
  score: number;
  stars: number;
}

export class SaveManager {
  private data: SaveData;

  constructor(private readonly storage: KeyValueStorage = pickStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const base = defaultSave();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings ?? {}) },
        bestScores: { ...(parsed.bestScores ?? {}) },
        stars: { ...(parsed.stars ?? {}) },
      };
    } catch {
      return defaultSave();
    }
  }

  private persist(): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage full / unavailable: keep in memory */
    }
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  get settings(): Readonly<Settings> {
    return this.data.settings;
  }

  setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.data.settings = { ...this.data.settings, [key]: value };
    this.persist();
  }

  markStorySeen(): void {
    this.data.storySeen = true;
    this.persist();
  }

  /** Records a finished level. Returns true if the level score is a new high score. */
  recordResult(r: LevelResult): boolean {
    let newHigh = false;
    if (r.completed) {
      this.data.highestLevel = Math.max(this.data.highestLevel, r.level + 1);
      this.data.stars[r.level] = Math.max(this.data.stars[r.level] ?? 0, r.stars);
      this.data.bestScores[r.level] = Math.max(this.data.bestScores[r.level] ?? 0, r.score);
    }
    if (r.score > this.data.highScore) {
      this.data.highScore = r.score;
      newHigh = true;
    }
    this.persist();
    return newHigh;
  }

  /** Surviving a challenge level unlocks the next one. Doesn't touch regular progress. */
  recordChallengeWin(level: number): void {
    this.data.highestChallengeLevel = Math.max(this.data.highestChallengeLevel, level + 1);
    this.persist();
  }

  /** Dev helper. */
  unlockUpTo(level: number): void {
    this.data.highestLevel = Math.max(this.data.highestLevel, level);
    this.persist();
  }

  totalStars(): number {
    return Object.values(this.data.stars).reduce((s, n) => s + n, 0);
  }

  /** Wipes progress but keeps audio/vibration settings. */
  resetProgress(): void {
    const settings = this.data.settings;
    this.data = { ...defaultSave(), settings, storySeen: true };
    this.persist();
  }
}

/** Shared instance used by the scenes. */
export const saveManager = new SaveManager();
