import { LEAGUES } from '../data/leagues';
import { TEAMS } from '../data/teams';
import type { SaveData } from '../save/SaveManager';
import type { Reward } from './Career';
import type { MatchConfig } from './Setup';
import { beaten } from './Unlocks';

export const cupRounds = ['Quarter-final', 'Semi-final', 'Cup final'];
export const worldRounds = ['Opening round', 'Round of 16', 'Quarter-final', 'Semi-final', 'World final'];
export const cupWins = (s: SaveData, league: number) => s.tour.cups[league] ?? 0;
export const cupsWon = (s: SaveData) => LEAGUES.filter((l) => cupWins(s, l.id) === cupRounds.length).length;
export const qualified = (s: SaveData) =>
  cupsWon(s) === LEAGUES.length && TEAMS.every((_, i) => beaten(s, i));

/** Liga 0 steht für die Weltmeisterschaft. Niederlagen lassen die aktuelle Runde offen. */
export function tournamentMatch(s: SaveData, league: number): MatchConfig | null {
  const world = league === 0;
  if (world ? !qualified(s) : !LEAGUES[league - 1] || !beaten(s, (league - 1) * 5)) return null;
  const round = world ? s.tour.finals : cupWins(s, league);
  const name = (world ? worldRounds : cupRounds)[round];
  if (!name) return null;
  const season = world ? s.tour.titles : 0;
  const offset = world
    ? round === 4
      ? 24
      : 15 + ((round * 2 + season) % 9)
    : (league - 1) * 5 + [1, 3, 4][round];
  const beach = world ? round === 1 : round === 1 && league % 2 === 1;
  const final = round === (world ? 4 : 2);
  const arena =
    world && final ? 'finals' : beach ? 'beach' : LEAGUES[world ? (round + season) % 5 : league - 1].arena;
  return {
    kind: beach ? 'beach' : 'quick',
    opponent: TEAMS[offset],
    arena,
    bestOf: final ? 3 : 1,
    target: beach ? 11 : world ? 15 : 7 + 2 * round,
    cap: Infinity,
    tournament: { league, round, season, name },
  };
}

/** Nur der nächste offene Sieg zählt. Ein wiederholtes Ergebnis vergibt keinen zweiten Bonus. */
export function advanceTournament(s: SaveData, config: MatchConfig, reward: Reward): void {
  const event = config.tournament;
  if (!event) return;
  const { league, round, season } = event;
  const next = tournamentMatch(s, league);
  if (
    !next ||
    next.tournament?.round !== round ||
    next.tournament.season !== season ||
    next.opponent.id !== config.opponent.id
  )
    return;
  let bonus = 0;
  if (league) {
    s.tour.cups[league] = round + 1;
    if (round + 1 === cupRounds.length) {
      bonus = 250 * league;
      reward.unlocks.push(LEAGUES[league - 1].name + ' trophy');
    }
  } else if (round + 1 === worldRounds.length) {
    s.tour.titles++;
    s.tour.finals = 0;
    bonus = 2500;
    reward.unlocks.push('World champion · Title #' + s.tour.titles);
  } else s.tour.finals++;
  if (bonus) {
    reward.coins += bonus;
    s.coins += bonus;
    s.totals.coinsEarned += bonus;
    reward.unlocks.push('Title bonus +' + bonus + ' coins');
  } else reward.unlocks.push(event.name + ' won · Next round open');
}
