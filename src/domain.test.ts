import { describe, expect, it } from 'vitest';
import { battleSchema, calculateStats, freshStore, setupKey, starterProducts, type Battle, type Outcome, type Setup } from './domain';
import { parseBackup } from './storage';

const mine: Setup = { blade: 'Dran Sword', ratchet: '3-60', bit: 'F' };
const opponent: Setup = { blade: 'Wizard Arrow', ratchet: '4-80', bit: 'B' };
function battle(outcome: Outcome, changes: Partial<Battle> = {}): Battle {
  return { id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z', mine, opponent, outcome, finish: outcome === 'draw' ? null : 'spin', ...changes };
}

describe('setup statistics', () => {
  it('groups detailed CX setups by their units, not the source name, and separates legacy entries', () => {
    const base = { blade: 'Phoenix Force WH', ratchet: 'M-65', bit: 'MT' };
    const cx = { chip: 'Phoenix 2', mainBlade: 'Force', assistBlade: 'Heavy', overBlade: 'Weight' };
    const recorded = { ...base, cx, bladeProductId: 'CX-20' };
    const variant = { ...recorded, cx: { ...cx, overBlade: 'Guard' } };
    const alias = { ...recorded, blade: 'My combo', cx: { ...cx, chip: ' phoenix   2 ' } };
    const battles = [
      battle('win', { mine: recorded, opponent: recorded }),
      battle('loss', { mine: alias, opponent: variant }),
      battle('win', { mine: variant }),
      battle('loss', { mine: base }),
    ];
    const [first, ...others] = calculateStats(battles);
    expect(first).toMatchObject({ wins: 1, losses: 1, winRate: 0.5 });
    expect(first?.matchups).toHaveLength(2);
    expect(others).toHaveLength(2);
    expect(parseBackup(JSON.stringify({ ...freshStore(), battles })).battles[0]?.mine).toEqual(recorded);
    expect(battleSchema.safeParse(battle('win', { mine: { ...recorded, cx: { ...cx, chip: '' } } })).success).toBe(false);
  });

  it('groups full combos after case/whitespace normalization, but keeps different bits separate', () => {
    const stats = calculateStats([
      battle('win'),
      battle('loss', { mine: { blade: ' dran   SWORD ', ratchet: '3-60', bit: 'f' } }),
      battle('win', { mine: { ...mine, bit: 'B' } }),
    ]);
    expect(stats).toHaveLength(2);
    expect(stats[0]).toMatchObject({ battles: 2, wins: 1, losses: 1, winRate: 0.5 });
    expect(setupKey({ ...mine, ratchet: '4-60' })).not.toBe(setupKey(mine));
  });

  it('excludes draws and does not weight wins by finish points', () => {
    const [stats] = calculateStats([battle('win', { finish: 'extreme' }), battle('loss', { finish: 'burst' }), battle('draw')]);
    expect(stats).toMatchObject({ wins: 1, losses: 1, draws: 1, decisive: 2, winRate: 0.5, pointsFor: 3, pointsAgainst: 2, lossFinishes: { spin: 0, over: 0, extreme: 0, burst: 1 } });
    expect(stats?.matchups[0]).toMatchObject({ wins: 1, losses: 1, draws: 1 });
  });

  it('requires five decisive results and strictly less than 50% to flag underperformance', () => {
    expect(calculateStats(Array.from({ length: 4 }, () => battle('loss')))[0]?.underperforming).toBe(false);
    expect(calculateStats([...Array.from({ length: 4 }, () => battle('loss')), battle('draw')])[0]?.underperforming).toBe(false);
    expect(calculateStats([battle('win'), ...Array.from({ length: 4 }, () => battle('loss'))])[0]).toMatchObject({ underperforming: true, winRate: 0.2 });
    expect(calculateStats([...Array.from({ length: 3 }, () => battle('win')), ...Array.from({ length: 3 }, () => battle('loss'))])[0]?.underperforming).toBe(false);
  });

  it('returns no rate for draw-only setups and no stats for an empty journal', () => {
    expect(calculateStats([battle('draw')])[0]).toMatchObject({ winRate: null, decisive: 0, underperforming: false });
    expect(calculateStats([])).toEqual([]);
  });
});

describe('record and backup validation', () => {
  it('rejects invalid finish/outcome pairs and empty part names', () => {
    expect(battleSchema.safeParse(battle('win', { finish: null })).success).toBe(false);
    expect(battleSchema.safeParse(battle('draw', { finish: 'spin' })).success).toBe(false);
    expect(battleSchema.safeParse(battle('loss', { mine: { ...mine, blade: ' ' } })).success).toBe(false);
  });

  it('round-trips complete backups and rejects duplicate IDs or unsupported versions', () => {
    const store = { ...freshStore(), battles: [battle('win')] };
    expect(parseBackup(JSON.stringify(store))).toEqual(store);
    expect(() => parseBackup(JSON.stringify({ ...store, version: 2 }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ ...store, battles: [store.battles[0], store.battles[0]] }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ ...store, products: [starterProducts[0], starterProducts[0]] }))).toThrow();
    expect(() => parseBackup('not json')).toThrow();
  });
});
