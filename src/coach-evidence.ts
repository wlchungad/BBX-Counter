import { findBlade } from './catalogue';
import { bladeIdentity, finishes, minimumCoachBattles, normalize, summarizeBattles, type Battle, type Setup, type SetupStats } from './domain';

const minimumMatchupBattles = 3;
const minimumOtherBattles = 2;

export type CoachSetup = Omit<Setup, 'ratchet' | 'bit'> & { ratchet: string | null; bit: string | null };
export type CoachStats = SetupStats<CoachSetup>;

export function coachBlade(setup: Setup): Setup {
  const name = normalize(setup.blade);
  return !setup.cx && ['hells nether', 'hells nether (normal mode)', 'hells nether (low mode)'].includes(name)
    ? { ...setup, blade: 'Hells Nether' } : setup;
}

export const coachBladeKey = (setup: Setup) => JSON.stringify(bladeIdentity(coachBlade(setup)));

export function coachBattles(battles: readonly Battle[]): Battle[] {
  return battles.map(battle => ({ ...battle, mine: coachBlade(battle.mine), opponent: coachBlade(battle.opponent) }));
}

export function coachPartOptions(battles: readonly Battle[], part: 'ratchet' | 'bit') {
  const options = new Map<string, string>();
  for (const { mine } of battles) {
    const key = normalize(mine[part]);
    if (!options.has(key)) options.set(key, mine[part]);
  }
  return options;
}

export function summarizeCoachSelection(battles: readonly Battle[], ratchet: string, bit: string): CoachStats | undefined {
  const matching = battles.filter(({ mine }) => (!ratchet || normalize(mine.ratchet) === ratchet)
    && (!bit || normalize(mine.bit) === bit));
  const first = matching[0]?.mine;
  if (!first) return undefined;
  const onlyPart = (part: 'ratchet' | 'bit') => {
    const options = coachPartOptions(matching, part);
    return options.size === 1 ? first[part] : null;
  };
  const setup: CoachSetup = { blade: first.blade, cx: first.cx, ratchet: onlyPart('ratchet'), bit: onlyPart('bit') };
  const key = JSON.stringify([bladeIdentity(first), setup.ratchet && normalize(setup.ratchet), setup.bit && normalize(setup.bit)]);
  return summarizeBattles(matching, () => ({ key, setup }))[0];
}

export function concreteCoachSetup(setup: CoachSetup): Setup | undefined {
  const { ratchet, bit } = setup;
  return ratchet === null || bit === null ? undefined : { ...setup, ratchet, bit };
}

export const holdsBladeFixed = (stats: CoachStats) => !stats.setup.cx && findBlade(stats.setup.blade)?.system !== 'cx';

export function coachEvidence(stats: CoachStats, recorded: readonly SetupStats[] = []) {
  const grouped = new Map<string, SetupStats['matchups'][number]>();
  for (const matchup of stats.matchups) {
    const key = JSON.stringify(bladeIdentity(matchup.opponent));
    const group = grouped.get(key);
    if (!group) {
      grouped.set(key, { ...matchup, winFinishes: { ...matchup.winFinishes }, lossFinishes: { ...matchup.lossFinishes } });
      continue;
    }
    group.wins += matchup.wins;
    group.losses += matchup.losses;
    group.draws += matchup.draws;
    for (const finish of finishes) {
      group.winFinishes[finish] += matchup.winFinishes[finish];
      group.lossFinishes[finish] += matchup.lossFinishes[finish];
    }
  }
  const opponentBlades = [...grouped.values()].map(({ opponent: { blade, cx }, ...results }) => {
    const { wins, losses } = results;
    const otherWins = stats.wins - wins, otherLosses = stats.losses - losses;
    const decisive = wins + losses;
    return {
      opponent: { blade, cx }, ...results, decisive, winRate: decisive ? wins / decisive : null,
      otherWins, otherLosses,
      considerAvoiding: stats.underperforming && decisive >= minimumMatchupBattles && losses > wins
        && losses * 2 > stats.losses && otherWins + otherLosses >= minimumOtherBattles && otherWins >= otherLosses,
    };
  }).sort((a, b) => Number(b.considerAvoiding) - Number(a.considerAvoiding) || b.decisive - a.decisive);
  const sameBladeSetups = holdsBladeFixed(stats) ? recorded.filter(entry => entry.key !== stats.key && holdsBladeFixed(entry)
    && normalize(entry.setup.blade) === normalize(stats.setup.blade))
    .sort((a, b) => Number(b.decisive >= minimumCoachBattles) - Number(a.decisive >= minimumCoachBattles)
      || (b.winRate ?? -1) - (a.winRate ?? -1) || b.decisive - a.decisive).slice(0, 5) : [];
  const mode = stats.decisive < minimumCoachBattles ? 'insufficient_data'
    : !stats.underperforming ? 'encouragement'
      : opponentBlades.some(entry => entry.considerAvoiding) ? 'matchup_focus' : 'setup_analysis';
  return { mode, opponentBlades, sameBladeSetups };
}
