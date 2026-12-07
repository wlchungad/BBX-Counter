import { describe, expect, it } from 'vitest';
import { bladeOptions, blades } from './catalogue';
import { stockCx } from './cx';
import { freshStore, storeSchema, type PartType } from './domain';
import { addIndividualPart, addRetailSet, collectionCatalogue, collectionProductName, matchesRetail, partChoices, retailOptions } from './retail';
import { parseBackup } from './storage';

const option = (id: string) => {
  const found = retailOptions.find(o => o.id === id);
  if (!found) throw new Error(`Missing retail option: ${id}`);
  return found;
};

describe('retail collection', () => {
  it('localizes saved stock titles without translating custom names or altering the saved product', () => {
    const store = addRetailSet(freshStore(), option('UX-20'));
    const stock = parseBackup(JSON.stringify(store)).products[0]!;
    expect(collectionProductName(stock, 'zh-HK')).toBe('榮耀女武神 (Glory Valkyrie) LF');
    expect(collectionProductName(stock, 'en')).toBe('Glory Valkyrie LF');
    expect(collectionProductName({ ...stock, id: 'CUSTOM-1' }, 'zh-HK')).toBe(stock.name);
    expect(collectionProductName({ ...stock, name: 'My Valkyrie' }, 'zh-HK')).toBe('My Valkyrie');
    expect(stock.name).toBe('Glory Valkyrie LF');
  });

  it('covers all blade releases with stock setups or loose parts, without owning the reference catalogue', () => {
    for (const blade of bladeOptions) {
      const name = blade.blade.startsWith('Hells Nether (') ? 'Hells Nether' : blade.blade;
      const candidates = retailOptions.filter(o => o.code === blade.productId.slice(0, 5)
        && (!o.random || o.code === 'BX-00' || o.id === blade.productId));
      expect(candidates.some(o => o.products.some(p => p.setup.blade === name) || o.parts.some(p => p.part === 'blade' && p.name === name)), blade.key).toBe(true);
    }
    const catalogue = collectionCatalogue(freshStore());
    expect(catalogue.products.every(p => !p.owned)).toBe(true);
    expect(catalogue.parts.every(p => !p.owned)).toBe(true);
    expect(new Set(retailOptions.map(o => o.id)).size).toBe(retailOptions.length);
    expect(matchesRetail(option('UX-20'), '榮耀女武神')).toBe(true);
  });

  it('adds every deck setup and loose part atomically and round-trips the collection', () => {
    const original = freshStore();
    const store = addRetailSet(original, option('CX-20'));
    expect(store.products.map(p => p.setup)).toEqual([
      { blade: 'Phoenix Force WH', ratchet: 'M-65', bit: 'MT', bladeProductId: 'CX-20', cx: {
        chip: 'Phoenix 2', mainBlade: 'Force', assistBlade: 'Heavy', overBlade: 'Weight',
      } },
      { blade: 'Shark Scale', ratchet: '1-70', bit: 'K', bladeProductId: 'CX-20' },
      { blade: 'Wizard Rod', ratchet: '8-80', bit: 'LR', bladeProductId: 'CX-20' },
    ]);
    expect(store.parts.map(p => [p.part, p.name])).toEqual([['blade', 'Hells Scythe Version 2.0'], ['bit', 'UF'], ['bit', 'HN'], ['bit', 'LO']]);
    expect([...store.products, ...store.parts].every(p => p.owned)).toBe(true);
    expect(original).toEqual(freshStore());
    expect(parseBackup(JSON.stringify(store))).toEqual(store);
    expect(() => addRetailSet(store, option('CX-20'))).toThrow('already in your collection');
    const ux10 = addRetailSet(freshStore(), option('UX-10'));
    expect(ux10.parts.map(p => p.name)).toEqual(['Hells Hammer', 'MN', 'P', 'R']);
    expect(addRetailSet(freshStore(), option('UX-21')).products).toHaveLength(3);
  });

  it('previews stock units, upgrades a matching legacy set without duplication, and stores standalone CX units', () => {
    const selected = option('CX-01');
    const stock = selected.products[0]!;
    const legacy = { ...stock, owned: true, setup: { ...stock.setup, cx: undefined } };
    const store = { ...freshStore(), products: [legacy] };
    expect(collectionCatalogue(store).products.find(p => p.id === stock.id)?.setup.cx).toEqual(stock.setup.cx);
    expect(addRetailSet(store, selected).products).toEqual([{ ...stock, owned: true }]);
    expect(store.products[0]?.setup.cx).toBeUndefined();
    expect(matchesRetail(option('CX-20'), 'Weight')).toBe(true);
    expect(blades.filter(b => b.system === 'cx' && !stockCx(b.name))).toEqual([]);
    const custom = addIndividualPart(store, 'overBlade', 'My Over Blade');
    expect(parseBackup(JSON.stringify(custom)).parts).toMatchObject([{ part: 'overBlade', name: 'My Over Blade', owned: true }]);
  });

  it('adds only the selected booster pull and keeps colour-only boosters as one option', () => {
    const store = addRetailSet(freshStore(), option('BX-14-02'));
    expect(store.products).toHaveLength(1);
    expect(store.products[0]).toMatchObject({ owned: true, setup: { blade: 'Shark Edge', ratchet: '4-80', bit: 'N', bladeProductId: 'BX-14-02' } });
    const catalogue = collectionCatalogue(store);
    expect(catalogue.products.filter(p => p.owned).map(p => p.id)).toEqual(['BX-14-02']);
    for (const code of ['UX-16', 'CX-18', 'CX-19']) expect(retailOptions.filter(o => o.code === code)).toHaveLength(1);
  });

  it.each<[PartType, string]>([['blade', 'Dran Sword'], ['ratchet', '3-60'], ['bit', 'B']])('saves an individual %s without creating a complete setup', (part, name) => {
    const store = addIndividualPart(freshStore(), part, name);
    expect(store.products).toEqual([]);
    expect(store.parts).toHaveLength(1);
    expect(store.parts[0]).toMatchObject({ part, name, owned: true, source: '' });
    expect(store.parts[0]).not.toHaveProperty('setup');
    expect(parseBackup(JSON.stringify(store))).toEqual(store);
    expect(() => addIndividualPart(store, part, ` ${name.toLowerCase()} `)).toThrow('already in your collection');
    expect(partChoices(part, store)).toContain(name);
  });

  it('preserves custom entries, rejects conflicting IDs, and restores ownership without duplicates', () => {
    const store = addRetailSet(freshStore(), option('BX-01'));
    store.products[0]!.owned = false;
    expect(addRetailSet(store, option('BX-01')).products).toHaveLength(1);
    const custom = { ...store.products[0]!, setup: { ...store.products[0]!.setup, bit: 'B' } };
    const changed = { ...store, products: [custom] };
    expect(() => addRetailSet(changed, option('BX-01'))).toThrow('different parts');
    expect(collectionCatalogue(changed).products.find(p => p.id === 'BX-01')).toEqual(custom);
    expect(changed.products[0]).toEqual(custom);
    expect(() => storeSchema.parse({ ...store, parts: [{ id: 'BX-01', part: 'bit', name: 'B', owned: true, source: '' }] })).toThrow();
  });
});
