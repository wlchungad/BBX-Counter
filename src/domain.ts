import { z } from 'zod';

const name = z.string().trim().min(1).max(80);
export const partTypes = ['blade', 'ratchet', 'bit'] as const;
export const cxUnitTypes = ['chip', 'mainBlade', 'assistBlade', 'overBlade'] as const;
export const collectionPartTypes = [...partTypes, ...cxUnitTypes] as const;
export type PartType = typeof collectionPartTypes[number];
const sourceUrl = z.string().url().refine(url => url.startsWith('https://'), 'Use an HTTPS source URL.').or(z.literal(''));
const cxBladeSchema = z.object({ chip: name, mainBlade: name, assistBlade: name, overBlade: name.optional() });
export type CxBlade = z.infer<typeof cxBladeSchema>;
export const setupSchema = z.object({ blade: name, ratchet: name, bit: name, bladeProductId: name.optional(), cx: cxBladeSchema.optional() });
export type Setup = z.infer<typeof setupSchema>;
export function setupPart(setup: Setup, part: PartType) {
  return part === 'blade' || part === 'ratchet' || part === 'bit' ? setup[part] : setup.cx?.[part];
}
export const finishSchema = z.enum(['spin', 'over', 'extreme', 'burst']);
export type Finish = z.infer<typeof finishSchema>;
export const outcomeSchema = z.enum(['win', 'loss', 'draw']);
export type Outcome = z.infer<typeof outcomeSchema>;
export const playstyleSchema = z.enum(['attack', 'defence', 'stamina', 'balanced']);
export type Playstyle = z.infer<typeof playstyleSchema>;
const playstyleOverridesSchema = z.record(z.string(), playstyleSchema.or(z.literal('unclassified'))).optional();
export const battleSchema = z.object({
  id: z.string().uuid(),
  date: z.string().datetime(),
  mine: setupSchema,
  opponent: setupSchema,
  outcome: outcomeSchema,
  finish: finishSchema.nullable(),
}).refine(b => b.outcome === 'draw' ? b.finish === null : b.finish !== null, {
  message: 'A decisive battle needs a finish; a draw has no finish.',
});
export type Battle = z.infer<typeof battleSchema>;
export const productSchema = z.object({
  id: name,
  name,
  setup: setupSchema,
  owned: z.boolean(),
  source: sourceUrl,
});
export type Product = z.infer<typeof productSchema>;
export const individualPartSchema = z.object({
  id: name,
  part: z.enum(collectionPartTypes),
  name,
  owned: z.boolean(),
  source: sourceUrl,
  sourceProductId: name.optional(),
});
export type IndividualPart = z.infer<typeof individualPartSchema>;
export const storeSchema = z.object({
  version: z.literal(1),
  battles: z.array(battleSchema).max(50000),
  products: z.array(productSchema).max(1000),
  parts: z.array(individualPartSchema).max(5000).default([]),
  playstyleOverrides: playstyleOverridesSchema,
}).superRefine((store, ctx) => {
  for (const [field, ids] of [
    ['battles', store.battles.map(b => b.id)],
    ['products', [...store.products, ...store.parts].map(p => p.id.toLowerCase())],
  ] as const) {
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', path: [field], message: 'Duplicate IDs are not allowed.' });
  }
});
export type Store = z.infer<typeof storeSchema>;
export const finishes: Finish[] = ['spin', 'over', 'extreme', 'burst'];
export const finishLabels = { spin: 'Spin finish', over: 'Over finish', extreme: 'Extreme finish', burst: 'Burst finish' } as const satisfies Record<Finish, string>;
export const points: Record<Finish, number> = { spin: 1, over: 2, extreme: 3, burst: 2 };
export const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
export const bladeIdentity = (setup: Setup) => setup.cx
  ? cxUnitTypes.map(part => normalize(setup.cx?.[part] ?? ''))
  : normalize(setup.blade);
export const setupKey = (setup: Setup) => JSON.stringify([bladeIdentity(setup), normalize(setup.ratchet), normalize(setup.bit)]);
export const setupLabel = (setup: Setup) => `${setup.blade} ${setup.ratchet} ${setup.bit}`;
const finishCounts = (): Record<Finish, number> => ({ spin: 0, over: 0, extreme: 0, burst: 0 });

interface Matchup {
  opponent: Setup;
  wins: number;
  losses: number;
  draws: number;
  winFinishes: Record<Finish, number>;
  lossFinishes: Record<Finish, number>;
}

export interface SetupStats<TSetup = Setup> {
  key: string;
  setup: TSetup;
  bladeProductIds: string[];
  battles: number;
  wins: number;
  losses: number;
  draws: number;
  decisive: number;
  winRate: number | null;
  winFinishes: Record<Finish, number>;
  lossFinishes: Record<Finish, number>;
  pointsFor: number;
  pointsAgainst: number;
  matchups: Matchup[];
}

export function calculateStats(battles: Battle[]): SetupStats[] {
  return summarizeBattles(battles, setup => ({ key: setupKey(setup), setup }));
}

export function summarizeBattles<TSetup>(battles: readonly Battle[], groupBy: (mine: Setup) => { key: string; setup: TSetup }): SetupStats<TSetup>[] {
  const groups = new Map<string, SetupStats<TSetup>>();
  for (const battle of battles) {
    const { key, setup } = groupBy(battle.mine);
    let stats = groups.get(key);
    if (!stats) {
      stats = {
        key, setup, bladeProductIds: [], battles: 0, wins: 0, losses: 0, draws: 0, decisive: 0,
        winRate: null, winFinishes: finishCounts(), lossFinishes: finishCounts(),
        pointsFor: 0, pointsAgainst: 0, matchups: [],
      };
      groups.set(key, stats);
    }
    stats.battles++;
    if (battle.mine.bladeProductId && !stats.bladeProductIds.includes(battle.mine.bladeProductId)) {
      stats.bladeProductIds.push(battle.mine.bladeProductId);
      stats.bladeProductIds.sort();
    }
    if (battle.outcome === 'win') stats.wins++;
    else if (battle.outcome === 'loss') stats.losses++;
    else stats.draws++;
    if (battle.finish && battle.outcome === 'win') {
      stats.pointsFor += points[battle.finish];
      stats.winFinishes[battle.finish]++;
    }
    if (battle.finish && battle.outcome === 'loss') {
      stats.pointsAgainst += points[battle.finish];
      stats.lossFinishes[battle.finish]++;
    }
    let matchup = stats.matchups.find(m => setupKey(m.opponent) === setupKey(battle.opponent));
    if (!matchup) {
      matchup = { opponent: battle.opponent, wins: 0, losses: 0, draws: 0, winFinishes: finishCounts(), lossFinishes: finishCounts() };
      stats.matchups.push(matchup);
    }
    if (battle.outcome === 'win') matchup.wins++;
    else if (battle.outcome === 'loss') matchup.losses++;
    else matchup.draws++;
    if (battle.finish && battle.outcome === 'win') matchup.winFinishes[battle.finish]++;
    if (battle.finish && battle.outcome === 'loss') matchup.lossFinishes[battle.finish]++;
    stats.decisive = stats.wins + stats.losses;
    stats.winRate = stats.decisive ? stats.wins / stats.decisive : null;
  }
  return [...groups.values()].sort((a, b) => b.battles - a.battles || a.key.localeCompare(b.key));
}

const source = 'https://beyblade.takaratomy.co.jp/english/gear/';
export const starterProducts: Product[] = [
  { id: 'BX-01', name: 'Dran Sword starter', setup: { blade: 'Dran Sword', ratchet: '3-60', bit: 'F' }, owned: false, source },
  { id: 'BX-02', name: 'Hells Scythe starter', setup: { blade: 'Hells Scythe', ratchet: '4-60', bit: 'T' }, owned: false, source },
  { id: 'BX-03', name: 'Wizard Arrow starter', setup: { blade: 'Wizard Arrow', ratchet: '4-80', bit: 'B' }, owned: false, source },
  { id: 'BX-04', name: 'Knight Shield starter', setup: { blade: 'Knight Shield', ratchet: '3-80', bit: 'N' }, owned: false, source },
  { id: 'UX-01', name: 'Dran Buster starter', setup: { blade: 'Dran Buster', ratchet: '1-60', bit: 'A' }, owned: false, source },
  { id: 'UX-02', name: 'Hells Hammer starter', setup: { blade: 'Hells Hammer', ratchet: '3-70', bit: 'H' }, owned: false, source },
  { id: 'UX-03', name: 'Wizard Rod booster', setup: { blade: 'Wizard Rod', ratchet: '5-70', bit: 'DB' }, owned: false, source },
];
export const freshStore = (): Store => ({ version: 1, battles: [], products: [], parts: [], playstyleOverrides: {} });
export function removeDefaultProducts(store: Store): Store {
  return { ...store, products: store.products.filter(p => !starterProducts.some(seed =>
    !p.owned && p.id === seed.id && p.name === seed.name && p.source === seed.source
    && setupKey(p.setup) === setupKey(seed.setup) && p.setup.bladeProductId === undefined,
  )) };
}
export const percentage = (rate: number | null) => rate === null ? '--' : `${Math.round(rate * 100)}%`;
