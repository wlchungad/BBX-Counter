import { Preferences } from '@capacitor/preferences';
import { freshStore, removeDefaultProducts, storeSchema, type Store } from './domain';

const KEY = 'bbx-counter-v1';

export async function loadStore(): Promise<Store> {
  const { value } = await Preferences.get({ key: KEY });
  if (value === null) return freshStore();
  return parseBackup(value);
}

export async function saveStore(store: Store): Promise<void> {
  const validated = storeSchema.parse(store);
  await Preferences.set({ key: KEY, value: JSON.stringify(validated) });
}

export function parseBackup(text: string): Store {
  return removeDefaultProducts(storeSchema.parse(JSON.parse(text)));
}
