import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshStore, starterProducts } from './domain';
import { loadStore, parseBackup, saveStore } from './storage';

const preferences = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock('@capacitor/preferences', () => ({ Preferences: preferences }));
beforeEach(() => { vi.resetAllMocks(); });

describe('local persistence', () => {
  it('starts empty and removes only untouched unowned defaults from old saves and backups', async () => {
    expect(freshStore()).toEqual({ version: 1, battles: [], products: [], parts: [], playstyleOverrides: {} });
    const products = starterProducts.map((p, index) => ({ ...p, owned: index === 0, name: index === 1 ? 'My edited set' : p.name }));
    const custom = { ...products[0]!, id: 'CUSTOM', owned: false };
    const old = JSON.stringify({ version: 1, battles: [], products: [...products, custom] });
    preferences.get.mockResolvedValue({ value: old });
    const loaded = await loadStore();
    expect(loaded.products).toEqual([products[0], products[1], custom]);
    expect(loaded.parts).toEqual([]);
    expect(parseBackup(old)).toEqual(loaded);
    expect(preferences.set).not.toHaveBeenCalled();
  });

  it('loads a fresh store only when no saved value exists', async () => {
    preferences.get.mockResolvedValue({ value: null });
    expect(await loadStore()).toEqual(freshStore());
    expect(preferences.set).not.toHaveBeenCalled();
  });

  it('does not overwrite malformed or unsupported saved data', async () => {
    preferences.get.mockResolvedValueOnce({ value: '{broken' }).mockResolvedValueOnce({ value: '{"version":99}' });
    await expect(loadStore()).rejects.toThrow();
    await expect(loadStore()).rejects.toThrow();
    expect(preferences.set).not.toHaveBeenCalled();
  });

  it('surfaces failed writes rather than treating them as a successful save', async () => {
    preferences.set.mockRejectedValue(new Error('Storage full'));
    await expect(saveStore(freshStore())).rejects.toThrow('Storage full');
  });
});
