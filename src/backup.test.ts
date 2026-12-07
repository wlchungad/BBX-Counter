import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshStore } from './domain';
import { exportBackup } from './backup';

const native = vi.hoisted(() => ({ writeFile: vi.fn(), share: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: native.writeFile },
  Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: native.share } }));
beforeEach(() => { vi.resetAllMocks(); });

describe('Android backup export', () => {
  it('localizes the share title without changing backup fields or catalogue names', async () => {
    const store = freshStore();
    store.parts.push({ id: 'PART-B', part: 'bit', name: 'B', owned: true, source: '' });
    native.writeFile.mockResolvedValue({ uri: 'file:///app/cache/backup.json' });
    native.share.mockResolvedValue({});
    await exportBackup(store, 'zh-HK');
    expect(JSON.parse(native.writeFile.mock.calls[0]![0].data)).toEqual(store);
    expect(native.share).toHaveBeenCalledWith({ title: 'BBX Counter 備份', files: ['file:///app/cache/backup.json'] });
  });

  it('writes the full journal to app cache and shares the returned file URI', async () => {
    const store = freshStore();
    native.writeFile.mockResolvedValue({ uri: 'file:///app/cache/backup.json' });
    native.share.mockResolvedValue({});
    await exportBackup(store);
    expect(JSON.parse(native.writeFile.mock.calls[0]![0].data)).toEqual(store);
    expect(native.writeFile.mock.calls[0]![0]).toMatchObject({ directory: 'CACHE', encoding: 'utf8' });
    expect(native.share).toHaveBeenCalledWith({ title: 'BBX Counter backup', files: ['file:///app/cache/backup.json'] });
  });

  it('surfaces file-write and share failures to the UI', async () => {
    native.writeFile.mockRejectedValueOnce(new Error('Disk full'));
    await expect(exportBackup(freshStore())).rejects.toThrow('Disk full');
    expect(native.share).not.toHaveBeenCalled();
    native.writeFile.mockResolvedValue({ uri: 'file:///app/cache/backup.json' });
    native.share.mockRejectedValue(new Error('Share failed'));
    await expect(exportBackup(freshStore())).rejects.toThrow('Share failed');
  });
});
