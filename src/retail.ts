import { bladeName, displayAssembly, INTEGRATED_RATCHET } from './catalogue';
import { stockCx } from './cx';
import {
  individualPartSchema, normalize, productSchema, setupKey, setupPart, storeSchema,
  type IndividualPart, type PartType, type Product, type Setup, type Store,
} from './domain';
import { AppError, type Locale } from './i18n';
import { retailData } from './retail-data';

export interface RetailOption {
  id: string;
  code: string;
  random: boolean;
  products: Product[];
  parts: IndividualPart[];
}

function stockSetupName({ blade, ratchet, bit }: Setup, locale: Locale) {
  return [bladeName(blade, locale), ratchet === INTEGRATED_RATCHET ? '' : ratchet, bit].filter(Boolean).join(' ');
}

export const retailOptions: RetailOption[] = retailData.flatMap<RetailOption>(row => {
  const products = row.setups.map(([blade, ratchet, bit], index): Product => {
    const id = row.setups.length === 1 ? row.id : `${row.id}-${String(index + 1).padStart(2, '0')}`;
    const cx = stockCx(blade);
    return productSchema.parse({
      id, name: stockSetupName({ blade, ratchet, bit }, 'en'),
      setup: { blade, ratchet, bit, bladeProductId: row.random && row.code !== 'BX-00' ? id : row.code, ...(cx ? { cx } : {}) },
      owned: false, source: row.source,
    });
  });
  const parts = row.loose.map(([part, name], index) => individualPartSchema.parse({
    id: `${row.id}-LOOSE-${index + 1}`, part, name, owned: false, source: row.source, sourceProductId: row.code,
  }));
  return row.random
    ? products.map(product => ({ id: product.id, code: row.code, random: true, products: [product], parts: [] }))
    : [{ id: row.id, code: row.code, random: false, products, parts }];
});
const stockProducts = new Map(retailOptions.flatMap(o => o.products).map(p => [normalize(p.id), p]));

export function retailLabel(option: RetailOption, locale: Locale): string {
  const code = option.code === 'BX-00' ? option.code : option.id;
  return `[${code}] ${option.products.map(p => bladeName(p.setup.blade, locale)).join(' + ')}`;
}

export function matchesRetail(option: RetailOption, query: string): boolean {
  const names = [retailLabel(option, 'zh-HK'), ...option.products.map(p => `${displayAssembly(p.setup, 'zh-HK')} ${p.setup.ratchet} ${p.setup.bit}`),
    ...option.parts.map(p => p.part === 'blade' ? bladeName(p.name, 'zh-HK') : p.name)];
  return normalize(names.join(' ')).includes(normalize(query));
}

function sameRetailSetup(saved: Product, stock: Product) {
  return setupKey(saved.setup) === setupKey(stock.setup) || (!saved.setup.cx && Boolean(stock.setup.cx)
    && setupKey(saved.setup) === setupKey({ ...stock.setup, cx: undefined }));
}

export function collectionProductName(product: Product, locale: Locale): string {
  const stock = stockProducts.get(normalize(product.id));
  return stock && product.name === stock.name && sameRetailSetup(product, stock)
    ? stockSetupName(stock.setup, locale)
    : product.name;
}

export function addRetailSet(store: Store, option: RetailOption): Store {
  const products = [...store.products];
  const parts = [...store.parts];
  let changed = false;
  for (const product of option.products) {
    const index = products.findIndex(p => normalize(p.id) === normalize(product.id));
    const existing = products[index];
    if (existing && !sameRetailSetup(existing, product)) throw new AppError('A saved entry uses this ID with different parts.');
    const cx = product.setup.cx;
    if (!existing || !existing.owned || (cx && !existing.setup.cx)) {
      changed = true;
      if (existing) products[index] = { ...existing, setup: cx ? { ...existing.setup, cx: { ...cx } } : existing.setup, owned: true };
      else products.push({ ...product, setup: { ...product.setup }, owned: true });
    }
  }
  for (const part of option.parts) {
    const index = parts.findIndex(p => normalize(p.id) === normalize(part.id));
    const existing = parts[index];
    if (existing && (existing.part !== part.part || normalize(existing.name) !== normalize(part.name))) throw new AppError('A saved entry uses this ID with different parts.');
    if (!existing || !existing.owned) {
      changed = true;
      if (existing) parts[index] = { ...existing, owned: true };
      else parts.push({ ...part, owned: true });
    }
  }
  if (!changed) throw new AppError('These parts are already in your collection.');
  return storeSchema.parse({ ...store, products, parts });
}

export function addIndividualPart(store: Store, part: PartType, name: string): Store {
  const entry = individualPartSchema.parse({ id: `PART-${crypto.randomUUID()}`, part, name, owned: true, source: '' });
  const existing = store.parts.find(p => p.part === part && normalize(p.name) === normalize(entry.name));
  if (existing?.owned) throw new AppError('These parts are already in your collection.');
  const parts = existing ? store.parts.map(p => p.id === existing.id ? { ...p, owned: true } : p) : [...store.parts, entry];
  return storeSchema.parse({ ...store, parts });
}

export function collectionCatalogue(store: Store): { products: Product[]; parts: IndividualPart[] } {
  const products = new Map(stockProducts);
  const parts = new Map(retailOptions.flatMap(o => o.parts).map(p => [normalize(p.id), p]));
  for (const product of store.products) {
    const key = normalize(product.id);
    const stock = products.get(key);
    const cx = !product.setup.cx && stock?.setup.cx && sameRetailSetup(product, stock) ? stock.setup.cx : undefined;
    products.set(key, cx ? { ...product, setup: { ...product.setup, cx } } : product);
  }
  for (const part of store.parts) parts.set(normalize(part.id), part);
  // Product IDs and individual-part IDs share the reference catalogue namespace.
  for (const product of store.products) parts.delete(normalize(product.id));
  for (const part of store.parts) products.delete(normalize(part.id));
  return { products: [...products.values()], parts: [...parts.values()] };
}

export function partChoices(part: PartType, store: Store): string[] {
  const catalogue = collectionCatalogue(store);
  return [...new Set([
    ...catalogue.products.map(p => setupPart(p.setup, part)).filter(name => name !== undefined),
    ...catalogue.parts.filter(p => p.part === part).map(p => p.name),
  ])].filter(name => name !== INTEGRATED_RATCHET).sort((a, b) => a.localeCompare(b));
}
