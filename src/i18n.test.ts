import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupSchema } from './domain';
import { detectLocale, formatBattleDate, formatError, isMessageKey, translate, zhHK } from './i18n';
import { loadLanguage, saveLanguage } from './Language';

const preferences = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock('@capacitor/preferences', () => ({ Preferences: preferences }));
beforeEach(() => { vi.resetAllMocks(); });

describe('language selection', () => {
  it('matches supported device languages in preference order without treating Simplified Chinese as Traditional Chinese', () => {
    for (const tag of ['zh-HK', 'zh-Hant', 'zh-Hant-HK', 'zh-TW', 'zh-MO']) {
      expect(detectLocale([tag, 'en-GB'])).toBe('zh-HK');
    }
    expect(detectLocale(['en-GB', 'zh-HK'])).toBe('en');
    expect(detectLocale(['fr-FR', 'zh-HK'])).toBe('zh-HK');
    expect(detectLocale(['zh-CN', 'zh-Hans-HK'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });

  it('uses a saved choice ahead of the device language and stores it separately from battle data', async () => {
    preferences.get.mockResolvedValueOnce({ value: null }).mockResolvedValueOnce({ value: 'en' }).mockResolvedValueOnce({ value: 'zh-HK' });
    expect(await loadLanguage(['zh-HK'])).toBe('zh-HK');
    expect(await loadLanguage(['zh-HK'])).toBe('en');
    expect(await loadLanguage(['en-GB'])).toBe('zh-HK');
    await saveLanguage('zh-HK');
    expect(preferences.set).toHaveBeenCalledExactlyOnceWith({ key: 'bbx-language', value: 'zh-HK' });
  });

  it('reports corrupt preferences and failed storage instead of replacing them silently', async () => {
    preferences.get.mockResolvedValue({ value: 'unsupported' });
    await expect(loadLanguage(['en'])).rejects.toThrow('Unsupported saved language');
    expect(preferences.set).not.toHaveBeenCalled();
    preferences.set.mockRejectedValue(new Error('Storage unavailable'));
    await expect(saveLanguage('zh-HK')).rejects.toThrow('Storage unavailable');
  });
});

describe('translated messages', () => {
  it('preserves interpolation fields across all translations and never reinterprets user values', () => {
    for (const [key, translated] of Object.entries(zhHK)) {
      const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
      expect(placeholders(translated), key).toEqual(placeholders(key));
      expect(translated.trim(), key).not.toBe('');
    }
    expect(translate('zh-HK', 'vs. {setup}', { setup: 'F' })).toBe('對手：F');
    expect(translate('en', 'vs. {setup}', { setup: '{user text}' })).toBe('vs. {user text}');
    expect(() => translate('zh-HK', '{count} battles')).toThrow('Missing translation value');
    expect(isMessageKey('__proto__')).toBe(false);
  });

  it('localizes invalid backup and field-validation errors at display time', () => {
    const invalid = setupSchema.safeParse({ blade: ' ', ratchet: '3-60', bit: 'F' });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      const message = formatError(invalid.error, 'zh-HK');
      expect(message).toContain('鋼刃（Blade）');
      expect(message).toContain('資料無效');
      expect(message).not.toContain('Too small');
    }
    expect(formatError(new Error('That set ID already exists.'), 'zh-HK')).toBe('此套裝編號已存在。');
    expect(formatError(new SyntaxError('Unexpected token'), 'zh-HK')).toContain('JSON 資料無效');
  });

  it('uses the chosen language for dates rather than the browser language', () => {
    const date = '2026-12-07T12:00:00';
    expect(formatBattleDate(date, 'zh-HK')).toContain('12月7日');
    expect(formatBattleDate(date, 'en')).toContain('7 Dec');
  });
});
