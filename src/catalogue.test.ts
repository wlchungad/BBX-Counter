import { describe, expect, it } from 'vitest';
import {
  bladeLabel, bladeOptions, blades, changePart, displaySetup, INTEGRATED_RATCHET,
  matchesBlade, optionLabel, prepareSetup, supportsCoaching,
} from './catalogue';
import { calculateStats, freshStore, setupKey, starterProducts, type Battle, type Setup } from './domain';
import { parseBackup } from './storage';

const optionsFor = (code: string) => bladeOptions.filter(o => o.productId === code || o.productId.startsWith(`${code}-`));
const contents = (code: string) => optionsFor(code).map(o => o.blade).sort();
const mine: Setup = { blade: 'Dran Sword', ratchet: '3-60', bit: 'F' };

describe('released blade catalogue', () => {
  it('covers numbered blade-bearing retail releases and BX-00 remakes, excluding accessories and future releases', () => {
    const accessories = [9, 10, 11, 12, 18, 25, 28, 29, 30, 32, 40, 41, 42, 43, 47, 51];
    const codes = (prefix: string, max: number) => Array.from({ length: max }, (_, i) => `${prefix}-${String(i + 1).padStart(2, '0')}`);
    const expected = ['BX-00', ...codes('BX', 54).filter(code => !accessories.includes(Number(code.slice(3)))), ...codes('CX', 20), ...codes('UX', 21)];
    expect([...new Set(bladeOptions.map(o => o.productId.slice(0, 5)))].sort()).toEqual(expected.sort());
    expect(contents('BX-00')).toContain('Storm Pegasis');
    expect(contents('BX-00')).toContain('Lightning L-Drago (Rapid Hit Type)');
    expect(new Set(bladeOptions.map(o => o.key)).size).toBe(bladeOptions.length);
    expect(blades.every(b => /[\u3400-\u9fff]/.test(b.zhHK))).toBe(true);
  });

  it('keeps deck contents and loose blades available', () => {
    expect(contents('CX-20')).toEqual(['Hells Scythe Version 2.0', 'Phoenix Force WH', 'Shark Scale', 'Wizard Rod']);
    expect(contents('UX-10')).toEqual(['Hells Hammer', 'Knight Mail', 'Ptera Swing', 'Tyranno Beat']);
  });

  it('lists every numbered booster pull unless the assortment only changes colour', () => {
    const outcomeCounts = {
      'BX-14': 6, 'BX-16': 3, 'BX-24': 6, 'BX-27': 3, 'BX-31': 6, 'BX-35': 6, 'BX-36': 3,
      'BX-39': 3, 'BX-48': 5, 'BX-50': 6, 'CX-05': 6, 'CX-06': 3, 'CX-08': 6, 'CX-17': 6,
      'CX-18': 1, 'CX-19': 1, 'UX-05': 3, 'UX-12': 6, 'UX-16': 1, 'UX-18': 6,
    };
    for (const [code, count] of Object.entries(outcomeCounts)) {
      const expected = count === 1 ? [code] : Array.from({ length: count }, (_, i) => `${code}-0${i + 1}`);
      expect(optionsFor(code).map(o => o.productId), code).toEqual(expected);
    }
    expect(optionsFor('BX-14').map(o => o.blade)).toEqual([
      'Shark Edge', 'Shark Edge', 'Dran Sword', 'Hells Scythe', 'Knight Shield', 'Wizard Arrow',
    ]);
    expect(optionsFor('UX-18').map(o => o.blade)).toEqual([
      'Mummy Curse', 'Mummy Curse', 'Pegasus Brush M', 'Sol Brave C', 'Dran Dagger', 'Weiss Tiger',
    ]);
    const option = optionsFor('BX-14')[1]!;
    expect(optionLabel(option, 'en')).toBe('[BX-14-02] Shark Edge');
    expect(option.source).toMatch(/\/bx14\.html$/);
    expect(matchesBlade(option, 'BX-14')).toBe(true);
    expect(matchesBlade(option, 'BX-14-01')).toBe(false);
    expect(setupKey({ ...mine, blade: option.blade, bladeProductId: 'BX-14-01' }))
      .toBe(setupKey({ ...mine, blade: option.blade, bladeProductId: option.productId }));
  });

  it('logs Hells Nether modes separately and leaves older mode-unspecified records intact', () => {
    const options = optionsFor('UX-21');
    expect(options.map(o => o.blade)).toEqual([
      'Hells Nether (Low Mode)', 'Hells Nether (Normal Mode)', 'Silver Wolf', 'Wyvern Hover',
    ]);
    expect(optionLabel(options[0]!, 'zh-HK')).toBe('[UX-21] 惡魔幽冥（低位模式） (Hells Nether (Low Mode))');
    const record = (blade: string, outcome: Battle['outcome']): Battle => ({
      id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z',
      mine: changePart({ ...mine, bit: 'Z' }, 'blade', blade, 'UX-21'),
      opponent: mine, outcome, finish: 'spin',
    });
    const store = { ...freshStore(), battles: [
      record('Hells Nether (Normal Mode)', 'win'), record('Hells Nether (Low Mode)', 'loss'), record('Hells Nether', 'loss'),
    ] };
    const restored = parseBackup(JSON.stringify(store));
    expect(restored).toEqual(store);
    expect(restored.battles.every(b => b.mine.ratchet === INTEGRATED_RATCHET && !supportsCoaching(b.mine))).toBe(true);
    const stats = calculateStats(restored.battles);
    expect(stats).toHaveLength(3);
    expect(stats.find(s => s.setup.blade === 'Hells Nether (Normal Mode)')?.winRate).toBe(1);
    expect(stats.find(s => s.setup.blade === 'Hells Nether (Low Mode)')?.winRate).toBe(0);
    expect(stats.find(s => s.setup.blade === 'Hells Nether')?.battles).toBe(1);
  });

  it('uses exact numbered English and bilingual HK labels and searches either language', () => {
    const option = bladeOptions.find(o => o.productId === 'UX-20')!;
    expect(optionLabel(option, 'en')).toBe('[UX-20] Glory Valkyrie');
    expect(optionLabel(option, 'zh-HK')).toBe('[UX-20] 榮耀女武神 (Glory Valkyrie)');
    for (const query of [' UX-20 ', 'glory valkyrie', '榮耀女武神']) expect(matchesBlade(option, query)).toBe(true);
    expect(bladeLabel({ blade: 'My custom blade', bladeProductId: 'CUSTOM-1' }, 'zh-HK')).toBe('[CUSTOM-1] My custom blade');
    expect(bladeLabel(mine, 'en')).toBe('Dran Sword');
  });

  it('keeps source numbers through backups without splitting statistics or altering old records and custom collections', () => {
    const record = (productId?: string): Battle => ({
      id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z',
      mine: productId ? { ...mine, bladeProductId: productId } : mine,
      opponent: mine, outcome: 'win', finish: 'spin',
    });
    const store = freshStore();
    store.products.push({ ...starterProducts[0]!, owned: true });
    store.products.push({ id: 'CUSTOM', name: 'My set', setup: mine, owned: true, source: '' });
    store.battles = [record(), record('BX-01'), record('BX-22')];
    const restored = parseBackup(JSON.stringify(store));
    expect(restored).toEqual(store);
    expect(restored.battles[0]!.mine).not.toHaveProperty('bladeProductId');
    const stats = calculateStats(restored.battles);
    expect(stats).toHaveLength(1);
    expect(stats[0]).toMatchObject({ battles: 3, winRate: 1, bladeProductIds: ['BX-01', 'BX-22'] });
    expect(setupKey(restored.battles[1]!.mine)).toBe(setupKey(mine));
    expect(displaySetup(restored.battles[2]!.mine, 'zh-HK')).toContain('[BX-22] 翔龍神劍 (Dran Sword)');
    expect(changePart(restored.battles[1]!.mine, 'blade', 'Custom')).not.toHaveProperty('bladeProductId');
    expect(changePart(restored.battles[1]!.mine, 'bit', 'B').bladeProductId).toBe('BX-01');
  });

  it('records integrated ratchets and rejects incompatible double-integrated combinations', () => {
    const glory = changePart(mine, 'blade', 'Glory Valkyrie', 'UX-20');
    expect(glory).toEqual({ blade: 'Glory Valkyrie', bladeProductId: 'UX-20', ratchet: INTEGRATED_RATCHET, bit: 'F' });
    expect(changePart(glory, 'blade', 'Wizard Rod', 'UX-03').ratchet).toBe('');
    expect(changePart(mine, 'bit', 'Tr').ratchet).toBe(INTEGRATED_RATCHET);
    expect(changePart(changePart(mine, 'bit', 'Op'), 'bit', 'B').ratchet).toBe('');
    expect(() => prepareSetup({ ...glory, bit: 'Tr' })).toThrow('ratchet-integrated bit');
    expect(supportsCoaching(glory)).toBe(false);
    expect(supportsCoaching({ ...mine, blade: 'Phoenix Force WH' })).toBe(false);
    expect(supportsCoaching(mine)).toBe(true);
  });
});
