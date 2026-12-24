import { MENU_TEXT, TEXTS } from '../../data/texts';
import { REPS, TECHNIQUES } from '../../data/techniques';
import { HERO, type StatKey } from '../../data/players';
import {
  nameOf,
  squad,
  startCoaching,
  statsOf,
  trainees,
  trainingSlots,
  trainMember,
} from '../../game/Roster';
import { strain, unavailable } from '../../game/Development';
import type { App } from '../../game/App';
import { buyTechnique, gymLevel, knows, workout, type Exercise } from '../../game/Academy';
import { coachingCost, ECONOMY } from '../../game/Economy';
import { button, h } from '../dom';
import { comboRow } from '../Combo';
import { condition } from '../Guide';
import { openDrill } from './GymDrill';
import { headshot, overall } from './PlayerStats';
import { faceTile } from './Squad';

type Act = (ok: boolean) => void;
const labels: Record<Exercise, string> = { ...TEXTS.statNames, stamina: 'Stamina', energy: 'Energy' };
const icons: Record<Exercise, string> = {
  power: '💪',
  serve: '🎯',
  jump: '🦘',
  speed: '⚡',
  reception: '🛡',
  setting: '🙌',
  stamina: '🫁',
  energy: '🔋',
};

let athlete = HERO;
export const selectAthlete = (id: string): void => {
  athlete = id;
};

function meter(level: number): HTMLElement {
  const bar = h('i');
  bar.style.width = (level / ECONOMY.maxStat) * 100 + '%';
  return h('div', 'meter', bar);
}

/** Spieler per Gesicht wählen, dann je Wert selbst trainieren (stärker) oder den Trainer bezahlen (nebenbei) */
export function gym(app: App, act: Act, redraw: () => void): HTMLElement {
  const s = app.save.data;
  if (!squad(s).includes(athlete)) athlete = HERO;
  const id = athlete;
  const hurt = !!unavailable(s, id);
  const busy = s.roster.drills[id];
  const used = trainees(s).length;
  const slots = trainingSlots(s);
  const play = (key: Exercise): void => {
    const team = key === 'stamina' || key === 'energy';
    const level = team ? gymLevel(s, key) : statsOf(s, id)[key];
    openDrill(key, team ? labels[key] : `${nameOf(id)} · ${labels[key]}`, level, (perfect) => {
      const before = team ? gymLevel(s, key) : statsOf(s, id)[key];
      act(team ? workout(s, key) : trainMember(s, id, key, perfect ? 2 : 1));
      const now = team ? gymLevel(s, key) : statsOf(s, id)[key];
      const text = `${labels[key]} +${now - before} · Level ${now}`;
      return unavailable(s, id) ? text + ' · Injured, rest 3 min' : text;
    });
  };
  const card = (key: StatKey) => {
    const level = statsOf(s, id)[key];
    const max = level >= ECONOMY.maxStat;
    const cost = coachingCost(level);
    return h(
      'section',
      'stat-card',
      h('span', 'icon', icons[key]),
      h('div', '', h('b', '', labels[key]), h('small', '', TEXTS.statHelp[key])),
      h('strong', '', String(level)),
      meter(level),
      button(max ? 'Max' : 'Train', () => play(key), 'primary', max || hurt),
      button(
        busy === key ? 'Coach working…' : max ? '—' : `Coach 🪙 ${cost}`,
        () => act(startCoaching(s, id, key)),
        'coach-btn',
        max || !!busy || hurt || used >= slots || s.coins < cost,
      ),
    );
  };
  const teamCard = (key: 'stamina' | 'energy') => {
    const level = gymLevel(s, key);
    return h(
      'section',
      'stat-card',
      h('span', 'icon', icons[key]),
      h(
        'div',
        '',
        h('b', '', labels[key]),
        h('small', '', key === 'stamina' ? 'Whole squad tires more slowly' : MENU_TEXT.Gym.recovery),
      ),
      h('strong', '', String(level)),
      meter(level),
      button(
        level >= ECONOMY.maxStat ? 'Max' : 'Train',
        () => play(key),
        'primary',
        level >= ECONOMY.maxStat,
      ),
    );
  };
  return h(
    'div',
    'gym',
    h('h2', '', '1 · Choose a player'),
    h(
      'div',
      'face-row',
      ...squad(s).map((p) =>
        faceTile(
          s,
          p,
          () => {
            athlete = p;
            redraw();
          },
          {
            selected: p === id,
            note: unavailable(s, p)
              ? 'Injured'
              : s.roster.drills[p]
                ? '⏳ ' + labels[s.roster.drills[p] as StatKey]
                : undefined,
          },
        ),
      ),
    ),
    h('h2', '', '2 · Pick a skill'),
    h(
      'div',
      'gym-head',
      headshot(s, id),
      h(
        'div',
        '',
        h('b', '', `${nameOf(id)} · OVR ${overall(statsOf(s, id))}`),
        condition(s, id, redraw),
        h(
          'small',
          strain(s, id) >= 68 ? 'warning' : 'help',
          strain(s, id) >= 68 ? MENU_TEXT.Gym.injury : MENU_TEXT.Gym.load,
        ),
      ),
      h(
        'div',
        'legend',
        h('span', 'active', h('b', '', 'Train'), ' You play the drill. +1, perfect +2. Right now.'),
        h(
          'span',
          'passive',
          h('b', '', 'Coach'),
          ` Costs coins. +1 after your next match. ${used}/${slots} busy.`,
        ),
      ),
    ),
    h('div', 'exercise-grid', ...(Object.keys(TEXTS.statNames) as StatKey[]).map(card)),
    h('h2', '', 'Whole team'),
    h('div', 'exercise-grid', teamCard('stamina'), teamCard('energy')),
  );
}

/** Techniken mit Tastenkombination: Vorführung und geführte Übung in der Halle */
export function techniques(app: App, act: Act): HTMLElement {
  const s = app.save.data;
  return h(
    'div',
    'list',
    h('p', 'help', 'The coach shows each move, then slows the game down until you can do it alone.'),
    h(
      'div',
      'technique-grid',
      ...TECHNIQUES.map((t) => {
        const reps = Math.min(REPS, s.practice[t.id] ?? 0);
        const mastered = reps >= REPS || (!!t.price && knows(s, t.id));
        return h(
          'section',
          'card technique' + (mastered ? ' selected' : ''),
          h('small', 'kind', t.kind === 'serve' ? 'Serve' : 'Attack'),
          h('h2', '', t.name),
          comboRow(
            t.combo.map((key) => ({ key, state: 'next' as const })),
            app.input,
          ),
          h('p', '', t.effect),
          h(
            'small',
            'help',
            mastered
              ? 'Mastered ✔'
              : t.price
                ? `Locked in matches · ${reps}/${REPS}`
                : `Usable now · ${reps}/${REPS}`,
          ),
          h(
            'div',
            'row',
            button(mastered ? 'Practice again' : 'Learn it', () => app.startTraining(t.id), 'primary'),
            t.price && !knows(s, t.id)
              ? button(`Buy 🪙 ${t.price}`, () => act(buyTechnique(s, t.id)), '', s.coins < t.price)
              : null,
          ),
        );
      }),
    ),
  );
}
