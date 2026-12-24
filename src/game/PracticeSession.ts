import { practice, reps } from './Academy';
import { ability } from '../data/abilities';
import type { SaveData } from '../save/SaveManager';
import type { Session } from './Session';

/** Nur regelkonforme eigene Aufschläge schreiben Trainingsfortschritt gut. */
export function bindPractice(
  session: Pick<Session, 'match' | 'hud' | 'lesson'> & { coach?: Session['coach'] },
  s: SaveData,
  progress: () => void,
) {
  const m = session.match;
  m.practice = true;
  m.abilities.free = true;
  const credit = (id: string) => {
    // Der Technik-Trainer zählt selbst
    if (session.coach) return;
    if (!practice(s, id)) return;
    progress();
    const name = id === 'jumpServe' ? 'Jump Serve' : ability(id).name;
    const unlocked = s.practice[id] === reps(id);
    session.hud?.banner(name + (unlocked ? ' UNLOCKED' : ' · ' + s.practice[id] + '/' + reps(id)), 'tip', 2);
    if (unlocked)
      session.lesson =
        name +
        ' learned · ' +
        (id === 'jumpServe'
          ? 'Hold, jump halfway, let go in gold'
          : 'Loadout → Equip · Use before ' + ability(id).trigger);
  };
  let serveSkill = '';
  m.events.on('serveReady', () => {
    serveSkill = '';
  });
  m.events.on('ability', (e) => {
    if (e.team) return;
    if (ability(e.id).trigger === 'serve') serveSkill = e.id;
    else credit(e.id);
  });
  m.events.on('contact', (e) => {
    if (e.team || e.kind !== 'serve' || !m.isHuman(m.player(e.playerId))) return;
    if (!m.pred.landsIn || m.pred.landZ >= 0) return;
    if (m.player(e.playerId).y > 0.15) credit('jumpServe');
    if (serveSkill) credit(serveSkill);
  });
}
