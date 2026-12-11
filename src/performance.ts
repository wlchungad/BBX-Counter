import { normalize, type Battle, type Playstyle } from './domain';

export type PlaystyleOverride = Playstyle | 'unclassified';
export type PlaystyleOverrides = Record<string, PlaystyleOverride>;

const defaultBitPlaystyles: Record<string, Playstyle> = {
  a: 'attack', b: 'stamina', bs: 'defence', c: 'attack', d: 'balanced', db: 'stamina',
  ds: 'defence', e: 'balanced', f: 'attack', fb: 'stamina', ff: 'attack', g: 'stamina',
  gb: 'stamina', gf: 'attack', gn: 'defence', gp: 'balanced', gr: 'attack', gu: 'balanced',
  h: 'balanced', hn: 'defence', ht: 'balanced', i: 'attack', j: 'attack', k: 'balanced',
  l: 'attack', lc: 'attack', lf: 'attack', lo: 'stamina', lp: 'balanced', lr: 'attack',
  m: 'balanced', mn: 'defence', mt: 'stamina', n: 'defence', nr: 'stamina', o: 'stamina',
  op: 'balanced', p: 'balanced', q: 'attack', r: 'attack', ra: 'attack', s: 'defence',
  t: 'balanced', tk: 'balanced', tp: 'balanced', tr: 'attack', u: 'balanced', uf: 'attack', un: 'defence',
  v: 'attack', w: 'defence', wb: 'stamina', ww: 'defence', y: 'stamina', z: 'balanced',
};

function reportedBladeName(name: string): string {
  return /^hells nether(?: \(normal mode\)| \(low mode\))?$/i.test(name.trim()) ? 'Hells Nether' : name.trim();
}

function resultCounts() {
  return { wins: 0, losses: 0, draws: 0, decisive: 0, winRate: null as number | null };
}

function finishCounts<T extends { wins: number; losses: number; draws: number; decisive: number; winRate: number | null }>(stats: T): T {
  stats.decisive = stats.wins + stats.losses;
  stats.winRate = stats.decisive ? stats.wins / stats.decisive : null;
  return stats;
}

export function defaultPlaystyleForBit(bit: string): Playstyle | undefined {
  return defaultBitPlaystyles[normalize(bit)];
}

export function resolvePlaystyle(bit: string, overrides: PlaystyleOverrides = {}): Playstyle | undefined {
  const key = normalize(bit);
  if (Object.hasOwn(overrides, key)) {
    const value = overrides[key];
    return value === 'unclassified' ? undefined : value;
  }
  return defaultPlaystyleForBit(bit);
}

export function summarizePerformance(battles: readonly Battle[], overrides: PlaystyleOverrides = {}) {
  const playstyles = new Map<Playstyle, ReturnType<typeof resultCounts>>([
    ['attack', resultCounts()],
    ['defence', resultCounts()],
    ['stamina', resultCounts()],
    ['balanced', resultCounts()],
  ]);
  const blades = new Map<string, { blade: string } & ReturnType<typeof resultCounts>>();
  let unclassifiedBattles = 0;

  for (const battle of battles) {
    const playstyle = resolvePlaystyle(battle.mine.bit, overrides);
    if (playstyle) {
      const styleStats = playstyles.get(playstyle)!;
      styleStats[battle.outcome === 'win' ? 'wins' : battle.outcome === 'loss' ? 'losses' : 'draws']++;
    } else {
      unclassifiedBattles++;
    }

    const blade = reportedBladeName(battle.mine.blade);
    const bladeKey = normalize(blade);
    let bladeStats = blades.get(bladeKey);
    if (!bladeStats) {
      bladeStats = { blade, ...resultCounts() };
      blades.set(bladeKey, bladeStats);
    }
    bladeStats[battle.outcome === 'win' ? 'wins' : battle.outcome === 'loss' ? 'losses' : 'draws']++;
  }

  return {
    playstyles: [...playstyles].map(([playstyle, stats]) => ({ playstyle, ...finishCounts(stats) })),
    blades: [...blades.values()].map(finishCounts).sort((a, b) => b.decisive - a.decisive || a.blade.localeCompare(b.blade)),
    unclassifiedBattles,
  };
}
