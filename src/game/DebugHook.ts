import { LEAGUES } from '../data/leagues';
import { TEAMS } from '../data/teams';
import type { App } from './App';
import { careerConfig } from './Setup';

export interface AutoResult {
  winner: number;
  points: [number, number];
  ticks: number;
  rallies: number;
}

/** Test-Haken für den Smoke-Test. Verändert keinen Spielstand. */
export function installDebugHook(app: App): void {
  const debug = {
    app,
    /** Spielt 1 Satz Bot gegen Bot mit Darstellung; turbo = Sim-Schritte je Taktschritt */
    autoMatch(turbo = 8, team = 6): Promise<AutoResult> {
      const t = TEAMS[team];
      const session = app.startMatch(
        {
          ...careerConfig(t),
          kind: 'quick',
          target: 8,
          cap: 14,
          bestOf: 1,
          arena: LEAGUES[t.league - 1].arena,
        },
        true,
        1234,
      );
      if (turbo > 1) debug.fast(turbo);
      let rallies = 0;
      session.match.events.on('point', () => rallies++);
      return new Promise((resolve) => {
        session.match.events.on('matchEnd', (e) => {
          app.turbo = 1;
          resolve({
            winner: e.winner,
            points: session.match.rules.history[0],
            ticks: session.match.tick,
            rallies,
          });
        });
      });
    },
    /** Zeitraffer: ohne Inszenierungen und Wiederholungen, die sonst in Echtzeit laufen */
    fast(turbo: number): void {
      const s = app.session;
      if (!s) return;
      s.view.cinematics.reset();
      s.view.cinematics.mode = 'off';
      s.replays = false;
      app.timeScale.clear();
      app.turbo = turbo;
    },
    stats: () => ({
      fps: app.loop.fps,
      drawCalls: app.renderer.drawCalls,
      quality: app.quality(),
      errors: app.errors,
    }),
    /** Inszenierung für Screenshots direkt abspielen */
    cinematic(id: string, player = 1): void {
      app.session?.view.cinematics.play(id, player, 5, false);
    },
  };
  (window as unknown as { __debug: typeof debug }).__debug = debug;
}
