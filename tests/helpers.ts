import { GameSession } from '../src/logic/GameSession';

/** A session with no random spawns and a fixed RNG. */
export function makeSession(level = 1, rngValue = 0.99, extra: Partial<ConstructorParameters<typeof GameSession>[0]> = {}) {
  const s = new GameSession({ level, width: 720, height: 1280, rng: () => rngValue, ...extra });
  s.spawningEnabled = false;
  return s;
}
