import { afterEach, describe, expect, it, vi } from 'vitest';
import { calculateStats, freshStore, starterProducts, type Battle, type IndividualPart, type SetupStats } from './domain';
import { buildPrompt, candidatesFor, requestAdvice, validateReport, type Report } from './gemini';
import { stockCx } from './cx';
import { collectionCatalogue } from './retail';
import { coachBattles, coachBladeKey, summarizeCoachSelection } from './coach-evidence';

const products = structuredClone(starterProducts);
function stats(underperforming = true): SetupStats {
  const battles: Battle[] = Array.from({ length: underperforming ? 5 : 2 }, () => ({
    id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z',
    mine: { blade: 'Dran Sword', ratchet: '3-60', bit: 'F' },
    opponent: { blade: 'Wizard Arrow', ratchet: '4-80', bit: 'B' },
    outcome: 'loss', finish: 'spin',
  }));
  return calculateStats(battles)[0]!;
}
const report: Report = {
  status: 'recommendations', summary: 'A tentative stamina experiment.',
  recommendations: [{
    part: 'bit', replacement: 'B', productId: 'BX-03', reason: 'All recorded losses were spin finishes.',
    tradeoff: 'Movement and launch technique may change results.', confidence: 'low',
    testPlan: 'Alternate original and changed setups for at least 10 further battles against the same opponents, same stadium and launch technique.',
  }],
};
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('grounded recommendations', () => {
  it('pools Hells Nether modes only for Coach, applies both filters and withholds changes for mixed builds', () => {
    const opponent = { blade: 'Wizard Arrow', ratchet: '4-80', bit: 'B' };
    const fight = (blade: string, bit: string, outcome: 'win' | 'loss'): Battle => ({
      id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z',
      mine: { blade, ratchet: 'Integrated', bit }, opponent, outcome, finish: 'spin',
    });
    const log = [
      fight('Hells Nether (Normal Mode)', 'Z', 'win'),
      fight('Hells Nether (Low Mode)', 'Z', 'loss'),
      fight('Hells Nether', 'z', 'loss'),
      fight('Hells Nether (Low Mode)', 'B', 'loss'),
      fight('Hells Nether (Normal Mode)', 'B', 'loss'),
    ];
    expect(new Set(log.map(b => coachBladeKey(b.mine))).size).toBe(1);
    const coachLog = coachBattles(log);
    expect(calculateStats(log)).toHaveLength(5);
    const combined = summarizeCoachSelection(coachLog, '', '')!;
    expect(combined).toMatchObject({ setup: { blade: 'Hells Nether', ratchet: 'Integrated', bit: null }, wins: 1, losses: 4 });
    const filtered = summarizeCoachSelection(coachLog, 'integrated', 'z');
    expect(filtered).toMatchObject({ setup: { bit: 'Z' }, decisive: 3, winRate: 1 / 3 });
    expect(summarizeCoachSelection(coachLog, '3-60', 'z')).toBeUndefined();
    const reversed = coachBattles(log.map(b => ({ ...b, opponent: b.mine, mine: b.opponent })));
    expect(JSON.parse(buildPrompt(summarizeCoachSelection(reversed, '', '')!, products)).opponentBlades)
      .toMatchObject([{ opponent: { blade: 'Hells Nether' }, decisive: 5 }]);
    const mixedStandard = summarizeCoachSelection(log.map((b, index) => ({
      ...b, mine: { blade: 'Dran Sword', ratchet: index === 0 ? '3-60' : '4-60', bit: 'F' },
    })), '', 'f')!;
    expect(JSON.parse(buildPrompt(mixedStandard, products))).toMatchObject({
      statistics: { setup: { ratchet: null, bit: 'F' } }, allowedCandidates: [],
    });
    expect(() => validateReport(report, mixedStandard, products)).toThrow('outside your catalogue');
  });

  it('uses separately owned parts without inventing the rest of a set', () => {
    const parts: IndividualPart[] = [
      { id: 'PART-B', part: 'bit', name: 'B', owned: true, source: '' },
      { id: 'PART-Tr', part: 'bit', name: 'Tr', owned: true, source: '' },
      { id: 'PART-UX', part: 'blade', name: 'Glory Valkyrie', owned: true, source: '' },
    ];
    expect(candidatesFor(stats(), [], parts)).toEqual([{ part: 'bit', replacement: 'B', productId: 'PART-B', owned: true }]);
    const advice = { ...report, recommendations: [{ ...report.recommendations[0]!, productId: 'PART-B' }] };
    expect(validateReport(advice, stats(), [], parts)).toEqual(advice);
    expect(() => validateReport(advice, stats(), [])).toThrow('outside your catalogue');
    const prompt = JSON.parse(buildPrompt(stats(), [], 'zh-HK', parts));
    expect(prompt.catalogue).toEqual([]);
    expect(prompt.individualParts).toEqual(parts);
    expect(prompt.individualParts[0]).not.toHaveProperty('setup');
  });

  it('reviews integrated and unspecified CX setups without allowing part changes', async () => {
    const integrated = { ...stats(), setup: { blade: 'Glory Valkyrie', ratchet: 'Integrated', bit: 'LF', bladeProductId: 'UX-20' } };
    const extra = [
      { ...products[0]!, id: 'UX-20', setup: integrated.setup },
      { ...products[0]!, id: 'CX-07', setup: { blade: 'Pegasus Blast A', ratchet: 'Integrated', bit: 'Tr' } },
    ];
    expect(candidatesFor(integrated, products)).toEqual([]);
    expect(candidatesFor(stats(), [...products, ...extra])).toEqual(candidatesFor(stats(), products));
    const observations: Report = { status: 'no_catalog_match', summary: 'Try testing across more opponents.', recommendations: [] };
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(observations) }] } }],
    }))));
    vi.stubGlobal('fetch', fetchMock);
    await expect(requestAdvice('test', 'gemini-2.5-flash', integrated, products)).resolves.toEqual(observations);
    expect(() => validateReport(report, integrated, products)).toThrow('outside your catalogue');
    const legacy = { ...stats(), setup: { blade: 'Dran Brave S', ratchet: '6-60', bit: 'V' } };
    expect(candidatesFor(legacy, products)).toEqual([]);
    await expect(requestAdvice('test', 'gemini-2.5-flash', legacy, products)).resolves.toEqual(observations);
  });

  it('requests and validates a single CX Expand unit from the same format', async () => {
    const all = collectionCatalogue(freshStore()).products;
    const cx = { ...stats(), setup: {
      blade: 'Phoenix Force WH', cx: stockCx('Phoenix Force WH'), ratchet: 'M-65', bit: 'MT',
    } };
    const parts: IndividualPart[] = [
      { id: 'PART-GUARD', part: 'overBlade', name: 'Guard', owned: true, source: '' },
      { id: 'PART-SLASH', part: 'assistBlade', name: 'Slash', owned: true, source: '' },
    ];
    const candidates = candidatesFor(cx, all, parts);
    expect(candidates[0]).toEqual({ part: 'overBlade', replacement: 'Guard', productId: 'PART-GUARD', owned: true });
    expect(candidates).toContainEqual({ part: 'overBlade', replacement: 'Guard', productId: 'CX-14', owned: false });
    expect(candidates).toContainEqual({ part: 'mainBlade', replacement: 'Fortress', productId: 'CX-14', owned: false });
    expect(candidates.some(c => c.productId === 'PART-SLASH')).toBe(false);
    const normal = { ...cx, setup: { blade: 'Dran Brave S', cx: stockCx('Dran Brave S'), ratchet: '6-60', bit: 'V' } };
    expect(candidatesFor(normal, all, parts).some(c => c.part === 'overBlade')).toBe(false);
    const recommendation = { ...report.recommendations[0]!, part: 'overBlade' as const, replacement: 'Guard', productId: 'CX-14' };
    const advice: Report = { ...report, recommendations: [recommendation] };
    expect(() => validateReport(advice, normal, all, parts)).toThrow('outside your catalogue');
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(advice) }] } }],
    })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(requestAdvice('test', 'gemini-2.5-flash', cx, all, 'en', parts)).resolves.toEqual(advice);
  });

  it('accepts only exact catalogue triples and rejects nonexistent sets, unchanged parts and duplicates', () => {
    expect(validateReport(report, stats(), products)).toEqual(report);
    for (const change of [{ productId: 'BX-999' }, { replacement: 'Imaginary Bit' }, { replacement: 'F', productId: 'BX-01' }]) {
      expect(() => validateReport({ ...report, recommendations: [{ ...report.recommendations[0], ...change }] }, stats(), products)).toThrow();
    }
    expect(() => validateReport({ ...report, recommendations: [report.recommendations[0], report.recommendations[0]] }, stats(), products)).toThrow();
  });

  it('enforces status and minimum sample consistency', () => {
    expect(() => validateReport(report, stats(false), products)).toThrow();
    expect(validateReport({ status: 'insufficient_data', summary: 'Record more results.', recommendations: [] }, stats(false), products).status).toBe('insufficient_data');
    expect(() => validateReport({ ...report, status: 'no_catalog_match' }, stats(), products)).toThrow();
    expect(() => validateReport({ ...report, recommendations: [] }, stats(), products)).toThrow();
  });

  it('uses encouragement only at or above 50% with enough decisive battles', () => {
    for (const wins of [3, 4]) {
      const strong = { ...stats(), wins, losses: 6 - wins, decisive: 6, winRate: wins / 6, underperforming: false };
      expect(validateReport({ status: 'encouragement', summary: 'Keep practising consistent launches.', recommendations: [] }, strong, products).status).toBe('encouragement');
      expect(() => validateReport(report, strong, products)).toThrow('inconsistent');
      expect(JSON.parse(buildPrompt(strong, products))).toMatchObject({ analysisMode: 'encouragement', allowedCandidates: [] });
    }
  });

  it('uses win and loss finishes to distinguish concentrated matchups from wider losses', () => {
    const mine = { blade: 'Glory Valkyrie', ratchet: 'Integrated', bit: 'LF' };
    const nether = { blade: 'Hells Nether (Low Mode)', ratchet: 'Integrated', bit: 'Z' };
    const other = { blade: 'Wizard Arrow', ratchet: '4-80', bit: 'B' };
    const fight = (opponent: Battle['opponent'], outcome: 'win' | 'loss', finish: Battle['finish'], mySetup = mine): Battle => ({
      id: crypto.randomUUID(), date: '2026-12-07T00:00:00.000Z', mine: mySetup, opponent, outcome, finish,
    });
    const losses = [fight(nether, 'loss', 'spin'), fight({ ...nether, bit: 'B' }, 'loss', 'spin'), fight(nether, 'loss', 'over')];
    const wins = [fight(other, 'win', 'burst'), fight(other, 'win', 'extreme')];
    const alternate = fight(nether, 'win', 'burst', { ...mine, bit: 'B' });
    const [focused, ...recorded] = calculateStats([...losses, ...wins, alternate]);
    const payload = JSON.parse(buildPrompt(focused!, products, 'en', [], recorded));
    expect(payload).toMatchObject({
      analysisMode: 'matchup_focus', allowedCandidates: [],
      statistics: { winFinishes: { burst: 1, extreme: 1 }, lossFinishes: { spin: 2, over: 1 } },
      opponentBlades: [{ opponent: { blade: nether.blade }, wins: 0, losses: 3, otherWins: 2, otherLosses: 0, considerAvoiding: true }, { considerAvoiding: false }],
      sameBladeSetups: [{ setup: { blade: mine.blade, bit: 'B' }, wins: 1 }],
    });
    expect(validateReport({ status: 'matchup_focus', summary: 'Try a different blade in this matchup.', recommendations: [] }, focused!, products).status).toBe('matchup_focus');
    expect(() => validateReport(report, focused!, products)).toThrow('inconsistent');
    const [spread] = calculateStats([...losses.slice(0, 2), ...wins, fight(other, 'loss', 'burst')]);
    expect(JSON.parse(buildPrompt(spread!, products)).analysisMode).toBe('setup_analysis');
    const [noComparison] = calculateStats([...losses, fight(nether, 'win', 'spin'), fight(nether, 'win', 'over')]);
    expect(JSON.parse(buildPrompt(noComparison!, products)).analysisMode).toBe('setup_analysis');
  });

  it('prioritizes owned candidates and exports aggregates without dates or credentials', () => {
    const owned = products.map(p => ({ ...p, owned: p.id === 'UX-03' }));
    expect(candidatesFor(stats(), owned)[0]?.owned).toBe(true);
    const prompt = JSON.parse(buildPrompt(stats(), owned));
    expect(candidatesFor(stats(), owned).every(candidate => candidate.part === 'ratchet' || candidate.part === 'bit')).toBe(true);
    expect(prompt.statistics.winRate).toBe(0);
    expect(prompt.statistics.lossFinishes.spin).toBe(5);
    expect(prompt).not.toHaveProperty('apiKey');
    expect(buildPrompt(stats(), owned)).not.toContain('2026-12-07');
  });
});

describe('Gemini transport', () => {
  it('requests Hong Kong Traditional Chinese prose without translating catalogue identifiers or enums', async () => {
    const localizedReport: Report = {
      ...report,
      summary: '可以嘗試更換軸心。',
      recommendations: report.recommendations.map(item => ({
        ...item, reason: '紀錄中有多次停轉落敗。', tradeoff: '發射技巧亦會影響結果。', testPlan: '交替使用原有配搭及新配搭，測試至少 10 場。',
      })),
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(localizedReport) }] } }],
    })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await requestAdvice('test', 'gemini-2.5-flash', stats(), products, 'zh-HK')).toEqual(localizedReport);
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body);
    const prompt = JSON.parse(body.contents[0].parts[0].text);
    expect(prompt.outputLocale).toBe('zh-HK');
    expect(prompt.outputLanguage).toContain('Traditional Chinese (Hong Kong)');
    expect(prompt.allowedCandidates).toEqual(JSON.parse(buildPrompt(stats(), products, 'en')).allowedCandidates);
    expect(prompt.catalogue).toEqual(products);
    expect(body.systemInstruction.parts[0].text).toContain('never translate them');
    expect(body.generationConfig.responseJsonSchema.properties.status.enum).toContain('recommendations');
  });

  it('sends the key in a header with low temperature and a JSON schema', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(report) }] } }] })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await requestAdvice('test-key', 'gemini-2.5-flash', stats(), products)).toEqual(report);
    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).not.toContain('test-key');
    expect(options.headers['x-goog-api-key']).toBe('test-key');
    const body = JSON.parse(options.body);
    expect(body.generationConfig.temperature).toBe(0.2);
    expect(body.generationConfig.responseJsonSchema.required).toContain('recommendations');
  });

  it('surfaces quota errors, blocked output and invalid JSON instead of inventing advice', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ finishReason: 'SAFETY' }] })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'not json' }] } }] })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(requestAdvice('test', 'gemini-2.5-flash', stats(), products)).rejects.toThrow('429');
    await expect(requestAdvice('test', 'gemini-2.5-flash', stats(), products)).rejects.toThrow('blocked or truncated');
    await expect(requestAdvice('test', 'gemini-2.5-flash', stats(), products)).rejects.toThrow();
  });

  it('times out stalled requests and rejects missing keys before contacting Google', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    const promise = requestAdvice('test', 'gemini-2.5-flash', stats(), products);
    const assertion = expect(promise).rejects.toThrow('45 seconds');
    await vi.advanceTimersByTimeAsync(45000);
    await assertion;
    await expect(requestAdvice('', 'gemini-2.5-flash', stats(), products)).rejects.toThrow('API key');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
