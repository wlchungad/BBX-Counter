import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { z } from 'zod';
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp,
  Crosshair, Download, History, LayoutDashboard, LoaderCircle, Package, Pencil,
  Plus, Settings, ShieldCheck, Sparkles, Swords, Target, Trash2, Trophy, Upload, X,
} from 'lucide-react';
import {
  battleSchema, calculateStats, collectionPartTypes, finishLabels, finishes, freshStore, minimumCoachBattles, normalize, outcomeSchema,
  partTypes, percentage, productSchema, setupKey, setupPart, setupSchema,
  type Battle, type CxBlade, type Finish, type IndividualPart, type Outcome, type PartType, type Product, type Setup, type SetupStats, type Store,
} from './domain';
import { buildPrompt, reportSchema, requestAdvice, SYSTEM_PROMPT, type Report } from './gemini';
import { coachBattles, coachBladeKey, coachEvidence, coachPartOptions, concreteCoachSetup, holdsBladeFixed, summarizeCoachSelection } from './coach-evidence';
import { loadStore, parseBackup, saveStore } from './storage';
import { exportBackup } from './backup';
import { useLanguage } from './Language';
import { AppError, formatBattleDate, formatError, isLocale, localeNames, partLabels, type Message, type MessageKey } from './i18n';
import {
  bladeName, bladeOptions, changePart, displayAssembly, displaySetup, findBlade, prepareSetup,
  INTEGRATED_RATCHET, integratedRatchet, matchesBlade, optionLabel, setupSearchText, supportsCoaching, type BladeOption,
} from './catalogue';
import { addIndividualPart, addRetailSet, collectionCatalogue, collectionProductName, matchesRetail, partChoices, retailLabel, retailOptions } from './retail';
import { stockCx } from './cx';

type Tab = 'dashboard' | 'history' | 'coach' | 'collection' | 'settings';
const navigation = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'history', label: 'Battle log', icon: History },
  { id: 'coach', label: 'Combo coach', icon: Sparkles },
  { id: 'collection', label: 'My collection', icon: Package },
] as const;
const cxAssemblyOrder = ['chip', 'overBlade', 'mainBlade', 'assistBlade'] as const satisfies readonly (keyof CxBlade)[];

function BeyIllustration() {
  return <svg className="bey-art" viewBox="0 0 330 280" aria-hidden="true">
    <defs>
      <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#eff8ec"/><stop offset=".45" stopColor="#9daa9b"/><stop offset="1" stopColor="#435a52"/></linearGradient>
      <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dcf891"/><stop offset="1" stopColor="#6c9c32"/></linearGradient>
    </defs>
    <g fill="none" stroke="#a8cb7b" opacity=".2"><ellipse cx="179" cy="145" rx="130" ry="88" transform="rotate(-23 179 145)"/><ellipse cx="179" cy="145" rx="150" ry="106" transform="rotate(-23 179 145)"/><path d="M20 210L300 70M58 245L310 130"/></g>
    <g transform="translate(173 135) rotate(-18)">
      <ellipse cy="49" rx="80" ry="23" fill="#000" opacity=".25"/>
      <path d="M-24 34L-16 73 0 89 18 70 27 33" fill="#607553"/>
      <path d="M-48 14L-47 45-20 57 27 56 50 37 49 6" fill="#a6c565" stroke="#40584c" strokeWidth="4"/>
      <path d="M-100-17L-68-55-39-50-18-80 24-69 35-42 75-43 99-7 77 17 82 49 43 66 18 53-14 75-52 57-52 30-86 20Z" fill="url(#metal)" stroke="#d1ddc6" strokeWidth="3"/>
      <path d="M-87-10L-58-35-37-24-13-60 13-52 22-22 63-29 76-5 48 14 65 33 38 47 13 32-9 56-36 42-31 12-62 10Z" fill="url(#lime)" stroke="#5c7e43" strokeWidth="3"/>
      <path d="M-63-9L-23-20-9-44 7-19 44-13 27 9 40 28 9 20-12 38-19 13-48 15Z" fill="#1e433b" stroke="#c4e799" strokeWidth="3"/>
      <circle r="23" fill="#bddc84" stroke="#dce9c4" strokeWidth="5"/>
      <path d="M-12 12L-3-14 11-7 1 1 14 6-6 15Z" fill="#234a39"/>
      <path d="M-75-31L-63-44M40-55L56-41M82 8L65 20M-30 59L-14 63" stroke="#fff" strokeWidth="5" opacity=".7"/>
    </g>
    <circle cx="55" cy="65" r="4" fill="#c4ec86"/><path d="M286 203v14m-7-7h14" stroke="#c4ec86" strokeWidth="2"/>
  </svg>;
}

function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{text}</p>{action}</div>;
}

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="dialog-head"><h2 id={titleId}>{title}</h2><button className="icon-button" aria-label={t('Close dialog')} onClick={onClose}><X size={22}/></button></div>
    {children}
  </dialog>;
}

function SetupFields({ legend, value, onChange, products, parts = [] }: { legend: string; value: Setup; onChange: (setup: Setup) => void; products: Product[]; parts?: IndividualPart[] }) {
  const { t, locale } = useLanguage();
  const id = useId();
  const [query, setQuery] = useState('');
  const options = useMemo<(BladeOption & { cx?: CxBlade })[]>(() => [
    ...bladeOptions,
    ...products.filter(p => findBlade(p.setup.blade)?.products.length !== 0
      && !bladeOptions.some(o => (o.productId === p.id || o.productId === p.setup.bladeProductId) && o.blade === p.setup.blade))
      .map(p => ({
        key: `${p.id}:${p.setup.blade}`, productId: p.setup.cx && !p.source ? p.setup.bladeProductId ?? '' : p.id,
        blade: p.setup.blade, source: p.source, cx: p.setup.cx,
      })),
    ...parts.filter(p => p.part === 'blade' && findBlade(p.name)?.products.length !== 0
      && !bladeOptions.some(o => o.productId === p.sourceProductId && o.blade === p.name))
      .map(p => ({ key: p.id, productId: p.sourceProductId ?? '', blade: p.name, source: p.source })),
  ], [products, parts]);
  const selected = options.find(o => o.productId === (value.bladeProductId ?? '') && o.blade === value.blade);
  const [custom, setCustom] = useState(Boolean(value.blade && !selected));
  const filtered = options.filter(o => o.key === selected?.key || matchesBlade(o, query));
  const stock = stockCx(value.blade);
  const cx = value.cx;
  const savedCx = products.filter(p => p.owned && p.setup.cx && normalize(p.setup.blade) === normalize(value.blade)
    && (!p.source || !stock || setupKey({ ...p.setup, cx: stock }) !== setupKey(p.setup)));
  return <fieldset className="setup-fields"><legend>{legend}</legend>
    <div className="blade-picker">
      <label>{t('Search blade catalogue')}<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('Product number, English or Chinese name')}/></label>
      <label>{t('blade')}<select required value={custom ? 'custom' : selected?.key ?? ''} onChange={e => {
        const key = e.target.value;
        setCustom(key === 'custom');
        if (key === 'custom') onChange(changePart(value, 'blade', value.blade));
        else {
          const option = options.find(o => o.key === key);
          const next = changePart(value, 'blade', option?.blade ?? '', option?.productId);
          onChange({ ...next, cx: option?.cx ?? stockCx(next.blade) });
        }
      }}>
        <option value="">{t('Choose a blade')}</option>
        <option value="custom">{t('Custom / not listed')}</option>
        {filtered.map(option => <option key={option.key} value={option.key}>{optionLabel(option, locale)}</option>)}
      </select></label>
      {custom && <>
        <label>{t('Custom blade name')}<input required maxLength={80} value={value.blade} onChange={e => onChange({ ...changePart(value, 'blade', e.target.value, value.bladeProductId), cx: value.cx })}/></label>
        <label>{t('Product number (optional)')}<input maxLength={80} value={value.bladeProductId ?? ''} placeholder="BX-00" onChange={e => onChange({ ...value, bladeProductId: e.target.value || undefined })}/></label>
      </>}
      {selected && !custom && <p className="selected-blade">{optionLabel(selected, locale)}{selected.source && <a className="source-link" href={selected.source} target="_blank" rel="noreferrer">{t('Product source')} <ArrowUpRight size={14}/></a>}</p>}
      {!filtered.length && <p className="muted" role="status">{t('No matching blades. Try another name or enter a custom blade.')}</p>}
    </div>
    {savedCx.length > 0 && <label className="cx-setup-picker">{t('Load a saved CX setup')}<select value="" onChange={e => {
      const saved = savedCx.find(p => p.id === e.target.value);
      if (saved) onChange(saved.setup);
    }}><option value="">{t('Choose a setup')}</option>{savedCx.map(p => <option key={p.id} value={p.id}>{p.name} / {displaySetup(p.setup, locale, false)}</option>)}</select></label>}
    {cx ? <fieldset className="cx-fields">
      <legend>{t('CX blade units')}</legend>
      {cxAssemblyOrder.map(part => <label key={part}>{t(partLabels[part])}{part === 'overBlade' ? ` (${t('Optional')})` : ''}
        <input required={part !== 'overBlade'} maxLength={80} list={`${id}-${part}`} value={cx[part] ?? ''} onChange={e =>
          onChange({ ...value, cx: { ...cx, [part]: part === 'overBlade' && !e.target.value ? undefined : e.target.value } })
        }/><datalist id={`${id}-${part}`}>{[...new Set([
          ...products.map(p => p.setup.cx?.[part]), ...parts.filter(p => p.part === part).map(p => p.name),
        ])].filter(unit => unit !== undefined).map(unit => <option key={unit} value={unit}/>)}</datalist>
      </label>)}
      {custom && !stock && <button type="button" className="text-button" onClick={() => onChange({ ...value, cx: undefined })}>{t('Remove CX blade details')}</button>}
    </fieldset> : (stock || (custom && !findBlade(value.blade))) && <button type="button" className="text-button cx-setup-picker" onClick={() => onChange({ ...value, cx: stock ?? { chip: '', mainBlade: '', assistBlade: '' } })}>
      {t(stock ? 'Use stock CX details' : 'Add CX blade details')}
    </button>}
    {(['ratchet', 'bit'] as const).map(part => <label key={part}>{t(part)}<input required maxLength={80} list={`${id}-${part}`} value={part === 'ratchet' && integratedRatchet(value) ? t('Integrated ratchet') : value[part]} readOnly={part === 'ratchet' && integratedRatchet(value)} placeholder={part === 'ratchet' ? '3-60' : 'F'}
      onChange={e => onChange(changePart(value, part, e.target.value))}/><datalist id={`${id}-${part}`}>
        {[...new Set([...products.map(p => p.setup[part]), ...parts.filter(p => p.part === part).map(p => p.name)])].filter(item => item !== INTEGRATED_RATCHET).map(item => <option key={item} value={item}/>)}
      </datalist></label>)}
    {integratedRatchet(value) && <p className="setup-note">{t('This part includes its ratchet. No separate ratchet is recorded.')}</p>}
  </fieldset>;
}

function BattleEditor({ initial, products, parts, busy, onSave, onClose }: { initial: Battle | null; products: Product[]; parts: IndividualPart[]; busy: boolean; onSave: (battle: Battle) => Promise<void>; onClose: () => void }) {
  const { t, locale } = useLanguage();
  const [mine, setMine] = useState<Setup>(initial?.mine ?? { blade: '', ratchet: '', bit: '' });
  const [opponent, setOpponent] = useState<Setup>(initial?.opponent ?? { blade: '', ratchet: '', bit: '' });
  const [outcome, setOutcome] = useState<Outcome>(initial?.outcome ?? 'win');
  const [finish, setFinish] = useState<Finish>(initial?.finish ?? 'spin');
  const [error, setError] = useState<unknown>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const battle = battleSchema.parse({ id: initial?.id ?? crypto.randomUUID(), date: initial?.date ?? new Date().toISOString(), mine: prepareSetup(mine), opponent: prepareSetup(opponent), outcome, finish: outcome === 'draw' ? null : finish });
      await onSave(battle);
    } catch (err) { setError(err); }
  }
  return <Dialog title={t(initial ? 'Edit battle' : 'Record a battle')} onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit}>
      <p className="muted">{t('One battle. Two setups. Every result counts.')}</p>
      <p className="muted">{t('Product numbers identify blade sources, not ownership. Random boosters contain one outcome, not all listed blades.')}</p>
      <SetupFields legend={t('My Beyblade')} value={mine} onChange={setMine} products={products} parts={parts}/>
      <SetupFields legend={t("Opponent's Beyblade")} value={opponent} onChange={setOpponent} products={products} parts={parts}/>
      <label>{t('My result')}<select value={outcome} onChange={e => setOutcome(outcomeSchema.parse(e.target.value))}><option value="win">{t('Win')}</option><option value="loss">{t('Loss')}</option><option value="draw">{t('Draw')}</option></select></label>
      {outcome !== 'draw' && <fieldset className="finish-fields"><legend>{t('How did the winner finish?')}</legend><div className="finish-grid">{finishes.map(f => <label className={finish === f ? 'selected' : ''} key={f}><input type="radio" name="finish" value={f} checked={finish === f} onChange={() => setFinish(f)}/>{t(finishLabels[f])}</label>)}</div></fieldset>}
      {error !== null && <p className="error" role="alert">{formatError(error, locale)}</p>}
      <button className="button primary full" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18}/> : <Check size={18}/>} {t('Save battle')}</button>
    </form>
  </Dialog>;
}

function BattleRows({ battles, onEdit, onDelete }: { battles: Battle[]; onEdit: (battle: Battle) => void; onDelete: (battle: Battle) => void }) {
  const { t, locale } = useLanguage();
  return <div className="battle-rows">{battles.map(battle => <div className="battle-row" key={battle.id}>
    <span className={`result-icon ${battle.outcome}`}>{battle.outcome === 'win' ? <ArrowUpRight size={21}/> : battle.outcome === 'loss' ? <ArrowDownLeft size={21}/> : <Swords size={19}/>}</span>
    <div className="battle-description"><strong>{displaySetup(battle.mine, locale)}</strong><span>{t('vs. {setup}', { setup: displaySetup(battle.opponent, locale) })}</span><small>{formatBattleDate(battle.date, locale)}</small></div>
    <div className="battle-result"><span className={`badge ${battle.outcome}`}>{t(battle.outcome)}</span><small>{t(battle.finish ? finishLabels[battle.finish] : 'No finish')}</small></div>
    <div className="row-actions"><button className="icon-button" aria-label={t('Edit battle {setup}', { setup: displaySetup(battle.mine, locale) })} onClick={() => onEdit(battle)}><Pencil size={16}/></button><button className="icon-button" aria-label={t('Delete battle {setup}', { setup: displaySetup(battle.mine, locale) })} onClick={() => onDelete(battle)}><Trash2 size={16}/></button></div>
  </div>)}</div>;
}

function StatsCard({ stats, onCoach }: { stats: SetupStats; onCoach: () => void }) {
  const { t, locale } = useLanguage();
  return <div className="setup-card"><div className="setup-top"><div className="setup-avatar"><Crosshair size={23}/></div><div><strong>{displayAssembly(stats.setup, locale)}</strong><span>{stats.setup.ratchet === INTEGRATED_RATCHET ? t('Integrated ratchet') : stats.setup.ratchet} / {stats.setup.bit}</span>{stats.bladeProductIds.length > 0 && <span>{stats.bladeProductIds.join(', ')}</span>}</div><b>{percentage(stats.winRate)}</b></div>
    <div className="rate-track"><div style={{ width: `${(stats.winRate ?? 0) * 100}%` }}/></div>
    <div className="setup-meta"><span>{stats.wins} {t('W')} <i>/</i> {stats.losses} {t('L')} <i>/</i> {stats.draws} {t('D')}</span><span>{t('{count} decisive', { count: stats.decisive })}</span></div>
    {stats.decisive >= minimumCoachBattles ? <button className="coach-link" onClick={onCoach}><Sparkles size={15}/>{t(stats.underperforming ? 'Room to improve' : 'Review with Coach')}<ChevronRight size={16}/></button> : <p className="sample-note">{t('{count} more decisive battles for assessment', { count: minimumCoachBattles - stats.decisive })}</p>}
  </div>;
}

function Coach({ battles, stats, products, parts, apiKey, model, initialKey, onSettings }: { battles: Battle[]; stats: SetupStats[]; products: Product[]; parts: IndividualPart[]; apiKey: string; model: string; initialKey: string; onSettings: () => void }) {
  const { t, locale } = useLanguage();
  const initial = stats.find(s => s.key === initialKey)?.setup;
  const [blade, setBlade] = useState(() => initial ? coachBladeKey(initial) : '');
  const [ratchet, setRatchet] = useState(() => initial ? normalize(initial.ratchet) : '');
  const [bit, setBit] = useState(() => initial ? normalize(initial.bit) : '');
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [copyError, setCopyError] = useState<unknown>(null);
  const [copied, setCopied] = useState(false);
  const revision = useRef(0);
  const journal = useMemo(() => coachBattles(battles), [battles]);
  const recorded = useMemo(() => calculateStats(journal), [journal]);
  const blades = useMemo(() => {
    const groups = new Map<string, { setup: Setup; battles: Battle[] }>();
    for (const battle of journal) {
      const key = coachBladeKey(battle.mine);
      const group = groups.get(key);
      if (group) group.battles.push(battle);
      else groups.set(key, { setup: battle.mine, battles: [battle] });
    }
    return groups;
  }, [journal]);
  const bladeKey = blade || blades.keys().next().value || '';
  const bladeBattles = blades.get(bladeKey)?.battles;
  const ratchets = coachPartOptions(bladeBattles ?? [], 'ratchet');
  const bits = coachPartOptions((bladeBattles ?? []).filter(b => !ratchet || normalize(b.mine.ratchet) === ratchet), 'bit');
  const selected = useMemo(() => bladeBattles && summarizeCoachSelection(bladeBattles, ratchet, bit), [bladeBattles, ratchet, bit]);
  const concrete = selected && concreteCoachSetup(selected.setup);
  const evidence = useMemo(() => selected ? coachEvidence(selected, recorded) : null, [selected, recorded]);
  useEffect(() => {
    revision.current++;
    setReport(null); setError(null); setCopyError(null); setCopied(false);
    return () => { revision.current++; };
  }, [selected, recorded, products, parts, locale]);
  async function analyze() {
    if (!selected) return;
    const requestRevision = revision.current;
    setBusy(true); setError(null); setReport(null);
    try {
      const result = await requestAdvice(apiKey, model, selected, products, locale, parts, recorded);
      if (revision.current === requestRevision) setReport(result);
    }
    catch (err) { if (revision.current === requestRevision) setError(err); }
    finally { setBusy(false); }
  }
  async function copyPrompt() {
    if (!selected) return;
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(`${SYSTEM_PROMPT}\n\nINPUT DATA:\n${buildPrompt(selected, products, locale, parts, recorded)}\n\nOUTPUT SCHEMA:\n${JSON.stringify(z.toJSONSchema(reportSchema), null, 2)}`);
      setCopied(true);
    } catch (err) { setCopyError(err); }
  }
  if (!stats.length) return <section className="panel"><Empty icon={<Sparkles/>} title={t('Your next combo starts with data')} text={t('Record battles first. Your coach will look for patterns, not guess at your setup.')}/></section>;
  return <div className="coach-layout"><section className="panel coach-input"><div className="eyebrow"><Sparkles size={15}/>{t('PERSONAL GEMINI COACH')}</div><h2>{t('A small change.')}<br/>{t('A smarter setup.')}</h2><p className="muted">{t('Compare finishes and opponents before changing parts.')}</p>
    <label>{t('blade')}<select value={bladeKey} disabled={busy} onChange={e => { setBlade(e.target.value); setRatchet(''); setBit(''); }}>
      {[...blades].map(([key, { setup }]) => <option key={key} value={key}>{displayAssembly(setup, locale)}</option>)}
    </select></label>
    <label>{t('ratchet')}<select value={ratchet} disabled={busy} onChange={e => {
      const next = e.target.value;
      setRatchet(next);
      if (bit && !bladeBattles?.some(b => (!next || normalize(b.mine.ratchet) === next) && normalize(b.mine.bit) === bit)) setBit('');
    }}><option value="">{t('All ratchets')}</option>
      {[...ratchets].map(([key, value]) => <option key={key} value={key}>{key === normalize(INTEGRATED_RATCHET) ? t('Integrated ratchet') : value}</option>)}
    </select></label>
    <label>{t('bit')}<select value={bit} disabled={busy} onChange={e => setBit(e.target.value)}><option value="">{t('All bits')}</option>
      {[...bits].map(([key, value]) => <option key={key} value={key}>{value}</option>)}
    </select></label>
    {selected?.setup.blade === 'Hells Nether' && <p className="muted">{t('Hells Nether includes Normal Mode, Low Mode and older records without a mode.')}</p>}
    {!selected && <p className="notice">{t('No battles match these filters.')}</p>}
    {selected && evidence && <><div className="coach-metrics"><div><b>{percentage(selected.winRate)}</b><span>{t('Win rate')}</span></div><div><b>{selected.decisive}</b><span>{t('Decisive battles')}</span></div></div>
      <h3 id="coach-finishes">{t('Finish breakdown')}</h3>
      <table className="coach-finishes" aria-labelledby="coach-finishes"><thead><tr><th scope="col">{t('Finish')}</th><th scope="col">{t('Wins')}</th><th scope="col">{t('Losses')}</th></tr></thead>
        <tbody>{finishes.map(f => <tr key={f}><th scope="row">{t(finishLabels[f])}</th><td>{selected.winFinishes[f]}</td><td>{selected.lossFinishes[f]}</td></tr>)}</tbody></table>
      <h3>{t('Results by opponent blade')}</h3>
      <ul className="coach-evidence">{evidence.opponentBlades.map(({ opponent, wins, losses, otherWins, otherLosses, considerAvoiding }) => <li key={JSON.stringify(opponent)}>
        <strong>{displayAssembly(opponent, locale)}</strong><span>{t('{wins} W / {losses} L', { wins, losses })}</span>
        {considerAvoiding && <p className="notice">{t('Consider a different blade against this opponent. Your record against other blades is {wins} W / {losses} L. This pattern does not prove a counter.', { wins: otherWins, losses: otherLosses })}</p>}
      </li>)}</ul>
      {holdsBladeFixed(selected) && <><h3>{t(concrete ? 'Other setups for this blade' : 'Recorded setups for this blade')}</h3>
        {evidence.sameBladeSetups.length ? <ul className="coach-evidence">{evidence.sameBladeSetups.map(entry => <li key={entry.key}>
          <strong>{entry.setup.ratchet === INTEGRATED_RATCHET ? t('Integrated ratchet') : entry.setup.ratchet} / {entry.setup.bit}</strong>
          <span>{t('{rate} over {count} decisive battles', { rate: percentage(entry.winRate), count: entry.decisive })}</span>
        </li>)}</ul> : <p className="muted">{t('Record another ratchet or bit setup with this blade to compare results.')}</p>}
      </>}
      {evidence.mode === 'insufficient_data' && <p className="notice"><CircleHelp size={18}/>{t('Coaching starts at 5 decisive battles. Draws do not count.')}</p>}
      {evidence.mode === 'encouragement' && <p className="notice"><CircleHelp size={18}/>{t('At or above 50%, Coach gives encouragement and general practice tips instead of part changes.')}</p>}
      {!concrete && <p className="notice"><CircleHelp size={18}/>{t('These filters include multiple setups. Select one ratchet and bit combination for part suggestions.')}</p>}
      {evidence.mode === 'setup_analysis' && concrete && !supportsCoaching(concrete) && <p className="notice"><CircleHelp size={18}/>{t('This setup can receive analysis but not automated part changes.')}</p>}
      <p className="privacy"><ShieldCheck size={16}/>{t('Analysis sends aggregate results, opponent setups, comparisons for the same blade, and your catalogue to Gemini. It does not send battle timestamps.')}</p>
      {!apiKey && <button className="button secondary full" onClick={onSettings}><Settings size={17}/>{t('Connect your Gemini key')}</button>}
      <button className="button primary full" disabled={busy || !apiKey || evidence.mode === 'insufficient_data'} onClick={() => void analyze()}>{busy ? <LoaderCircle className="spin" size={18}/> : <Sparkles size={18}/>} {t(busy ? 'Analysing your setup...' : 'Analyse this setup')}</button>
      <button className="text-button" onClick={() => void copyPrompt()}>{t(copied ? 'Prompt copied' : 'Copy prompt to review or use manually')}</button>
    </>}
    {error !== null && <p className="error" role="alert">{formatError(error, locale)}</p>}
    {copyError !== null && <p className="error" role="alert">{t('Could not copy the prompt.')} {formatError(copyError, locale)}</p>}
  </section><section className="panel coach-output"><div className="section-heading"><h2>{t('Your recommendations')}</h2><span className="badge neutral">{t('AI-assisted')}</span></div>
    {!report ? <Empty icon={<Target/>} title={t(busy ? 'Looking for the right adjustment' : 'Evidence before upgrades')} text={t('Coach reviews your finishes and matchups before suggesting a practice tip or a part change.')}/> : <>
      <p className="report-summary">{report.summary}</p>
      {report.recommendations.map((item, index) => {
        const product = products.find(p => p.id === item.productId) ?? parts.find(p => p.id === item.productId)!;
        return <article className="recommendation" key={`${item.part}-${item.replacement}`}><div className="eyebrow">{t('EXPERIMENT {number}', { number: String(index + 1).padStart(2, '0') })} <span>{t(item.confidence === 'low' ? 'low confidence' : 'moderate confidence')}</span></div>
          <h3>{t('Replace {current} with {replacement}', { current: concrete ? setupPart(concrete, item.part) ?? '' : '', replacement: item.replacement })}</h3><p>{item.reason}</p>
          <div className="product-reference"><Package size={19}/><div><strong>{'setup' in product ? product.setup.cx && !product.source ? t('Saved CX setup') : product.id : product.sourceProductId ?? t('Individual part')} / {product.name}</strong><span>{t(product.owned ? 'Already in your collection' : 'Not marked as owned')}</span></div>{product.source && <a href={product.source} target="_blank" rel="noreferrer" aria-label={t('Source for {id}', { id: product.id })}><ArrowUpRight size={19}/></a>}</div>
          <p className="tradeoff"><strong>{t('Tradeoff & uncertainty:')}</strong> {item.tradeoff}</p><p className="test-plan"><strong>{t('Test it:')}</strong> {item.testPlan}</p>
        </article>;
      })}
    </>}
    <p className="footnote">{t('Recommendations are experiments, not guarantees. Launch technique, stadium and opponent mix also affect results.')}</p>
  </section></div>;
}

function Collection({ store, busy, onSave }: { store: Store; busy: boolean; onSave: (store: Store) => Promise<void> }) {
  const { t, locale } = useLanguage();
  const [adding, setAdding] = useState<'set' | 'part' | 'custom' | 'cx' | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [part, setPart] = useState<PartType>('blade');
  const [partName, setPartName] = useState('');
  const [customName, setCustomName] = useState('');
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [source, setSource] = useState('');
  const [setup, setSetup] = useState<Setup>({ blade: '', ratchet: '', bit: '' });
  const [error, setError] = useState<unknown>(null);
  const [removing, setRemoving] = useState<{ type: 'products' | 'parts'; id: string; name: string } | null>(null);
  const catalogue = useMemo(() => collectionCatalogue(store), [store]);
  const selected = retailOptions.find(o => o.id === selectedId);
  const choices = partChoices(part, store);
  function open(mode: 'set' | 'part') {
    setAdding(mode); setError(null); setQuery(''); setSelectedId(''); setPartName(''); setCustomName('');
    setId(''); setName(''); setSource(''); setSetup({ blade: '', ratchet: '', bit: '' });
  }
  function customize(product: Product) {
    setError(null);
    setAdding('cx');
    setName('');
    setSetup({ ...product.setup, cx: product.setup.cx ?? stockCx(product.setup.blade) });
  }
  async function save(change: () => Store, close = false) {
    setError(null);
    try {
      await onSave(change());
      if (close) { setAdding(null); setRemoving(null); }
    } catch (err) { setError(err); }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void save(() => {
      if (adding === 'set') {
        if (!selected) throw new AppError('Choose a set or booster outcome.');
        return addRetailSet(store, selected);
      }
      if (adding === 'part') return addIndividualPart(store, part, partName === 'custom' ? customName : partName);
      const prepared = setupSchema.parse(prepareSetup(setup));
      if (adding === 'cx' && !prepared.cx) throw new AppError('Add CX blade details before saving.');
      if (adding === 'cx' && store.products.some(p => setupKey(p.setup) === setupKey(prepared))) throw new AppError('These parts are already in your collection.');
      const product = productSchema.parse({
        id: adding === 'cx' ? `CUSTOM-${crypto.randomUUID()}` : id, name, setup: prepared, owned: true, source: adding === 'cx' ? '' : source,
      });
      if ([...store.products, ...store.parts].some(p => normalize(p.id) === normalize(product.id))) throw new AppError('That set ID already exists.');
      return { ...store, products: [...store.products, product] };
    }, true);
  }
  return <><section className="panel">
    <div className="section-heading collection-heading"><div><h2>{t('Your parts, connected')}</h2><p className="muted">{t('Add the sets and individual parts you own.')}</p></div>
      <div className="collection-actions"><button className="button secondary" disabled={busy} onClick={() => open('set')}><Plus size={17}/>{t('Add set')}</button><button className="button secondary" disabled={busy} onClick={() => open('part')}><Plus size={17}/>{t('Add part')}</button></div>
    </div>
    <p className="notice"><CircleHelp size={18}/>{t('The reference catalogue is separate from your collection. Only items you add are marked as owned.')}</p>
    {!store.products.length && !store.parts.length && <Empty icon={<Package/>} title={t('Your collection is empty')} text={t('Add a set or a separately purchased blade, ratchet or bit.')}/>}
    {error !== null && !adding && !removing && <p className="error" role="alert">{formatError(error, locale)}</p>}
    <div className="product-grid">{store.products.map(product => <article className={`product-card ${product.owned ? 'owned' : ''}`} key={product.id}>
      <div className="product-top"><span className="eyebrow">{product.setup.bladeProductId ?? product.id}</span><button className={`ownership ${product.owned ? 'active' : ''}`} disabled={busy} aria-pressed={product.owned} onClick={() => void save(() => ({ ...store, products: store.products.map(p => p.id === product.id ? { ...p, owned: !p.owned } : p) }))}>{product.owned && <Check size={13}/>} {t(product.owned ? 'Owned' : 'Mark owned')}</button></div>
      <div className="product-art"><Crosshair size={40}/></div><h3>{collectionProductName(product, locale)}</h3>
      <div className="part-chips">{partTypes.map(type => <span key={type}>{type === 'blade' ? displayAssembly(product.setup, locale, true) : product.setup[type] === INTEGRATED_RATCHET ? t('Integrated ratchet') : product.setup[type]}</span>)}</div>
      {product.source && <a className="source-link" href={product.source} target="_blank" rel="noreferrer">{t('Product source')} <ArrowUpRight size={14}/></a>}
      {(product.setup.cx || stockCx(product.setup.blade)) && <button className="text-button" disabled={busy} onClick={() => customize(product)}><Pencil size={14}/>{t('Customize CX blade')}</button>}
      <button className="text-button" disabled={busy} onClick={() => { setError(null); setRemoving({ type: 'products', id: product.id, name: collectionProductName(product, locale) }); }}><Trash2 size={14}/>{t('Remove from collection')}</button>
    </article>)}
    {store.parts.map(item => <article className={`product-card ${item.owned ? 'owned' : ''}`} key={item.id}>
      <div className="product-top"><span className="eyebrow">{item.sourceProductId ?? t('Individual part')}</span><button className={`ownership ${item.owned ? 'active' : ''}`} disabled={busy} aria-pressed={item.owned} onClick={() => void save(() => ({ ...store, parts: store.parts.map(p => p.id === item.id ? { ...p, owned: !p.owned } : p) }))}>{item.owned && <Check size={13}/>} {t(item.owned ? 'Owned' : 'Mark owned')}</button></div>
      <div className="product-art"><Crosshair size={40}/></div><h3>{item.part === 'blade' ? bladeName(item.name, locale) : item.name}</h3><span className="badge neutral">{t(partLabels[item.part])}</span>
      {item.source && <a className="source-link" href={item.source} target="_blank" rel="noreferrer">{t('Product source')} <ArrowUpRight size={14}/></a>}
      <button className="text-button" disabled={busy} onClick={() => { setError(null); setRemoving({ type: 'parts', id: item.id, name: item.part === 'blade' ? bladeName(item.name, locale) : item.name }); }}><Trash2 size={14}/>{t('Remove from collection')}</button>
    </article>)}</div>
  </section>
  {adding && <Dialog title={t(adding === 'part' ? 'Add part' : adding === 'cx' ? 'Customize CX blade' : 'Add set')} onClose={() => { if (!busy) setAdding(null); }}><form onSubmit={submit}>
    {adding === 'set' && <>
      <p className="muted">{t('Fixed sets add all included parts. For a random booster, choose the outcome you received.')}</p>
      <label>{t('Search sets')}<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('Product number, English or Chinese name')}/></label>
      <label>{t('Choose a set or booster outcome.')}<select required value={selectedId} onChange={e => setSelectedId(e.target.value)}><option value="">{t('Choose a set or booster outcome.')}</option>
        {retailOptions.filter(o => o.id === selectedId || matchesRetail(o, query)).map(option => <option key={option.id} value={option.id}>{retailLabel(option, locale)}</option>)}
      </select></label>
      {selected && <div className="set-contents"><h3>{t('Included parts')}</h3>
        {selected.products.map(p => <p key={p.id}>{displaySetup(p.setup, locale)}</p>)}
        {selected.parts.map(p => <p key={p.id}>{t(partLabels[p.part])}: {p.part === 'blade' ? bladeName(p.name, locale) : p.name}</p>)}
        {selected.random && <p className="notice">{t('Only this booster outcome will be added.')}</p>}
      </div>}
      <button type="button" className="text-button" onClick={() => { setAdding('custom'); setError(null); }}>{t('Custom / not listed')}</button>
    </>}
    {adding === 'part' && <>
      <label>{t('Part type')}<select value={part} onChange={e => { setPart(z.enum(collectionPartTypes).parse(e.target.value)); setPartName(''); setQuery(''); setError(null); }}>{collectionPartTypes.map(type => <option key={type} value={type}>{t(partLabels[type])}</option>)}</select></label>
      <label>{t('Search parts')}<input type="search" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <label>{t('Part name')}<select required value={partName} onChange={e => setPartName(e.target.value)}><option value="">{t('Choose a part')}</option><option value="custom">{t('Custom / not listed')}</option>
        {choices.filter(value => value === partName || normalize(part === 'blade' ? bladeName(value, 'zh-HK') : value).includes(normalize(query))).map(value => <option key={value} value={value}>{part === 'blade' ? bladeName(value, locale) : value}</option>)}
      </select></label>
      {partName === 'custom' && <label>{t('Custom part name')}<input required maxLength={80} value={customName} onChange={e => setCustomName(e.target.value)}/></label>}
      <p className="muted">{t('Only this part is added. No complete Beyblade or source set is assumed.')}</p>
    </>}
    {(adding === 'custom' || adding === 'cx') && <>
      {adding === 'cx' ? <p className="muted">{t('Save as a new setup. The original collection entry stays unchanged.')}</p>
        : <label>{t('Set ID')}<input required maxLength={80} value={id} onChange={e => setId(e.target.value)}/></label>}
      <label>{t('Set name')}<input required maxLength={80} value={name} onChange={e => setName(e.target.value)}/></label>
      <SetupFields legend={t('Included parts')} value={setup} onChange={setSetup} products={catalogue.products} parts={catalogue.parts}/>
      {adding === 'custom' && <label>{t('Official source URL (optional)')}<input type="url" value={source} onChange={e => setSource(e.target.value)} placeholder="https://..."/></label>}
    </>}
    {error !== null && <p className="error" role="alert">{formatError(error, locale)}</p>}
    <button className="button primary full" disabled={busy || (adding === 'set' && !selected)}><Plus size={18}/>{t(adding === 'part' ? 'Save part' : adding === 'cx' ? 'Save custom CX setup' : 'Save set')}</button>
  </form></Dialog>}
  {removing && <Dialog title={t('Remove from collection')} onClose={() => { if (!busy) setRemoving(null); }}>
    <p>{t('Remove {name}? Battle records will not change.', { name: removing.name })}</p>
    {error !== null && <p className="error" role="alert">{formatError(error, locale)}</p>}
    <div className="dialog-actions"><button className="button secondary" disabled={busy} onClick={() => setRemoving(null)}>{t('Cancel')}</button><button className="button danger" disabled={busy} onClick={() => void save(() => removing.type === 'products'
      ? { ...store, products: store.products.filter(p => p.id !== removing.id) }
      : { ...store, parts: store.parts.filter(p => p.id !== removing.id) }, true)}>{t('Confirm')}</button></div>
  </Dialog>}
  </>;
}

export default function App() {
  const { t, locale, changeLanguage, languageBusy } = useLanguage();
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<MessageKey | ''>('');
  const [tab, setTab] = useState<Tab>('dashboard');
  const [editor, setEditor] = useState<Battle | null | undefined>(undefined);
  const [confirm, setConfirm] = useState<{ title: MessageKey; text: Message; action: () => Promise<void> } | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [coachKey, setCoachKey] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const importInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    loadStore().then(value => { if (active) setStore(value); }).catch(() => {
      if (active) { setError(new AppError('Saved data could not be read. Nothing was overwritten. Restore a valid backup or explicitly reset local data in Settings.')); setTab('settings'); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const stats = useMemo(() => calculateStats(store?.battles ?? []), [store]);
  const catalogue = useMemo(() => collectionCatalogue(store ?? freshStore()), [store]);
  const battles = useMemo(() => [...(store?.battles ?? [])].reverse(), [store]);
  const wins = battles.filter(b => b.outcome === 'win').length;
  const losses = battles.filter(b => b.outcome === 'loss').length;
  const overallRate = wins + losses ? wins / (wins + losses) : null;
  const best = [...stats].filter(s => s.decisive >= 5).sort((a, b) => (b.winRate ?? 0) - (a.winRate ?? 0) || b.decisive - a.decisive)[0];
  const recent = battles.slice(0, 10).reverse();
  async function commit(next: Store) {
    if (saving.current) throw new AppError('A save is already in progress. Please wait.');
    saving.current = true; setBusy(true);
    try { await saveStore(next); setStore(next); setError(null); }
    finally { saving.current = false; setBusy(false); }
  }
  async function safely(action: () => Promise<void>) {
    try { await action(); } catch (err) { setError(err); }
  }
  function openCoach(key: string) { setCoachKey(key); setTab('coach'); }
  function deleteBattle(battle: Battle) {
    setConfirm({ title: 'Delete this battle?', text: { key: '{mine} vs. {opponent}. Your setup statistics will update. This cannot be undone.', values: { mine: displaySetup(battle.mine, locale), opponent: displaySetup(battle.opponent, locale) } }, action: async () => {
      if (!store) throw new AppError('Local data is unavailable.');
      await commit({ ...store, battles: store.battles.filter(b => b.id !== battle.id) });
    } });
  }
  async function importFile(file: File) {
    if (file.size > 10 * 1024 * 1024) throw new AppError('Backup is too large. Maximum size is 10 MB.');
    const imported = parseBackup(await file.text());
    setConfirm({ title: 'Restore this backup?', text: { key: 'Replace local data with {battles} battles, {sets} setup entries and {parts} individual parts? Export your current data first; this cannot be undone.', values: { battles: imported.battles.length, sets: imported.products.length, parts: imported.parts.length } }, action: async () => { await commit(imported); setNotice('Backup restored successfully.'); } });
  }
  const visibleBattles = battles.filter(b => (filter === 'all' || b.outcome === filter) && normalize(`${setupSearchText(b.mine)} ${setupSearchText(b.opponent)}`).includes(normalize(search)));
  const descriptions: Record<Tab, MessageKey> = {
    dashboard: 'A little data. A better battle.',
    history: 'Every battle tells you something.',
    coach: 'Find the next move for your combo.',
    collection: 'Build your personal parts catalogue.',
    settings: 'Your data. Your Gemini. Your control.',
  };
  return <div className="app-shell">
    <aside className="sidebar"><a className="brand" href="#" onClick={e => { e.preventDefault(); setTab('dashboard'); }}><div className="brand-mark"><Crosshair size={27}/></div><span>BBX<span className="brand-light">COUNTER</span><small>{t('THE BATTLE JOURNAL')}</small></span></a>
      <div className="nav-label">{t('YOUR WORKSPACE')}</div><nav aria-label={t('Main navigation')}>{navigation.map(item => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><item.icon size={20}/><span>{t(item.label)}</span>{item.id === 'coach' && <span className="mini-tag">AI</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="local-card"><ShieldCheck size={22}/><strong>{t('Made for your battles.')}</strong><p>{t('Saved on your device.')}<br/>{t('Ready for your next launch.')}</p><span><i/>{t('LOCAL-FIRST')}</span></div><button className={`settings-link ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}><Settings size={19}/>{t('Settings & backups')}</button><div className="sidebar-footer"><span className="avatar">BX</span><div><strong>{t('Beyblade X analyser')}</strong><small>{t('Personal workspace')}</small></div></div></div>
    </aside>
    <main><header className="topbar"><div><span className="breadcrumb">{t('Workspace')} <ChevronRight size={13}/></span><span>{t(tab === 'settings' ? 'Settings' : navigation.find(n => n.id === tab)!.label)}</span></div><button className="icon-button mobile-settings" aria-label={t('Settings')} onClick={() => setTab('settings')}><Settings size={21}/></button><span className="device-tag"><span/>{t('On-device storage')}</span></header>
      <div className="page-content"><div className="page-heading"><div><div className="eyebrow">{t('LET IT RIP. MAKE IT COUNT.')}</div><h1>{t(tab === 'dashboard' ? 'Battle overview' : tab === 'settings' ? 'Settings & backups' : navigation.find(n => n.id === tab)!.label)}</h1><p>{t(descriptions[tab])}</p></div>{tab !== 'settings' && <button className="button primary" disabled={!store || busy} onClick={() => setEditor(null)}><Plus size={19}/>{t('Record battle')}</button>}</div>
      {error !== null && <div className="error banner" role="alert">{formatError(error, locale)}<button className="icon-button" aria-label={t('Dismiss error')} onClick={() => setError(null)}><X size={17}/></button></div>}
      {notice && <div className="notice banner" role="status">{t(notice)}<button className="icon-button" aria-label={t('Dismiss notice')} onClick={() => setNotice('')}><X size={17}/></button></div>}
      {loading ? <Empty icon={<LoaderCircle className="spin"/>} title={t('Opening your battle journal')} text={t('Loading data from this device.')}/> : <>
      {tab === 'dashboard' && <>
        <section className="hero"><div className="hero-copy"><span className="hero-tag"><i/>{t('YOUR NEXT WIN STARTS HERE')}</span><h2>{t('Know your combo.')}<br/><span>{t('Own the arena.')}</span></h2><p>{t('Track your battles, discover what works,')}<br className="desktop-break"/> {t('and give every launch a purpose.')}</p><button className="button lime" disabled={!store || busy} onClick={() => setEditor(null)}>{t('Log your next battle')} <ArrowRight size={17}/></button></div><BeyIllustration/><span className="hero-caption">{t('TRACK. LEARN. EVOLVE.')}</span></section>
        <div className="metrics-grid"><div className="metric"><div className="metric-label">{t('Total battles')} <Swords size={19}/></div><b>{battles.length}</b><span>{t('Your journey so far')}</span></div><div className="metric"><div className="metric-label">{t('Overall win rate')} <Trophy size={19}/></div><b>{percentage(overallRate)}</b><span><strong>{t('{count} wins', { count: wins })}</strong> {t('in {count} decisive battles', { count: wins + losses })}</span></div><div className="metric"><div className="metric-label">{t('Setups tested')} <Crosshair size={19}/></div><b>{stats.length}</b><span>{t('Blade + ratchet + bit')}</span></div><div className="metric"><div className="metric-label">{t('Top setup')} <Target size={19}/></div><b className="top-setup">{best ? bladeName(best.setup.blade, locale) : t('Not enough data')}</b><span>{best ? `${best.setup.ratchet === INTEGRATED_RATCHET ? t('Integrated ratchet') : best.setup.ratchet} / ${best.setup.bit} / ${t('{rate} wins', { rate: percentage(best.winRate) })}` : t('Requires 5 decisive battles')}</span></div></div>
        <div className="dashboard-grid"><section className="panel"><div className="section-heading"><div><h2>{t('Setup performance')}</h2><p className="muted">{t('Find your most reliable combination.')}</p></div><span className="badge neutral">{t('{count} setups', { count: stats.length })}</span></div>
          {stats.length ? <div className="setups-list">{stats.slice(0, 3).map(s => <StatsCard stats={s} key={s.key} onCoach={() => openCoach(s.key)}/>)}</div> : <Empty icon={<Crosshair/>} title={t('Meet your first winning combo')} text={t("Record a battle to see each setup's win rate and finish patterns.")} action={<button className="text-button" disabled={!store} onClick={() => setEditor(null)}>{t('Record your first battle')} <ArrowRight size={15}/></button>}/>}
          {stats.length > 3 && <button className="text-button" onClick={() => setTab('history')}>{t('View all setups')} <ArrowRight size={15}/></button>}
          <p className="footnote">{t('Win rate = wins / (wins + losses). Draws are excluded.')}</p>
        </section><div className="dashboard-right"><section className="panel form-panel"><div className="section-heading"><h2>{t('Recent form')}</h2><span className="muted">{t('Last 10 battles')}</span></div>{recent.length ? <><div className="form-chart">{recent.map((b, i) => <div key={b.id} className={`form-bar ${b.outcome}`}><span>{t(b.outcome === 'win' ? 'W' : b.outcome === 'loss' ? 'L' : 'D')}</span><i/><small>{i + 1}</small></div>)}</div><p className="chart-legend"><i className="win-dot"/>{t('Win')} <i className="loss-dot"/>{t('Loss')} <i className="draw-dot"/>{t('Draw')}</p></> : <Empty icon={<History/>} title={t('A fresh starting line')} text={t('Your last 10 battle outcomes will appear here.')}/>}</section>
          <section className="coach-teaser"><span className="teaser-icon"><Sparkles size={23}/></span><span className="eyebrow">{t('A SECOND OPINION')}</span><h2>{t('Give your combo')}<br/>{t('a little direction.')}</h2><p>{t('Personal Gemini coaching, grounded in your results and your parts.')}</p><button className="text-button" onClick={() => setTab('coach')}>{t('Explore combo coach')} <ArrowRight size={17}/></button></section>
        </div></div>
        <section className="panel recent-panel"><div className="section-heading"><div><h2>{t('Recent battles')}</h2><p className="muted">{t('The story behind your stats.')}</p></div><button className="text-button" onClick={() => setTab('history')}>{t('View battle log')} <ArrowRight size={16}/></button></div>{battles.length ? <BattleRows battles={battles.slice(0, 4)} onEdit={setEditor} onDelete={deleteBattle}/> : <div className="quiet-empty"><Swords size={20}/><span>{t('No battles yet. Your arena is waiting.')}</span></div>}</section>
      </>}
      {tab === 'history' && <><section className="panel"><div className="section-heading"><h2>{t('All setup statistics')}</h2><span className="badge neutral">{t('{count} setups', { count: stats.length })}</span></div>{stats.length ? <div className="all-setups">{stats.map(s => <StatsCard key={s.key} stats={s} onCoach={() => openCoach(s.key)}/>)}</div> : <Empty icon={<Target/>} title={t('No setups tested yet')} text={t('Start recording battles to compare your combinations.')}/>}</section><section className="panel"><div className="section-heading"><h2>{t('Battle history')}</h2><span className="muted">{t('{count} records', { count: visibleBattles.length })}</span></div><div className="filters"><input aria-label={t('Search battle setups')} placeholder={t("Search my or opponent's setup...")} value={search} onChange={e => setSearch(e.target.value)}/><select aria-label={t('Filter result')} value={filter} onChange={e => setFilter(e.target.value)}><option value="all">{t('All results')}</option><option value="win">{t('Wins')}</option><option value="loss">{t('Losses')}</option><option value="draw">{t('Draws')}</option></select></div>{visibleBattles.length ? <BattleRows battles={visibleBattles} onEdit={setEditor} onDelete={deleteBattle}/> : <Empty icon={<History/>} title={t('No battles to show')} text={t(battles.length ? 'Try a different search or result filter.' : 'Record your first battle to begin your journal.')}/>}</section></>}
      {tab === 'coach' && <Coach battles={battles} stats={stats} products={catalogue.products} parts={catalogue.parts} apiKey={apiKey} model={model} initialKey={coachKey} onSettings={() => setTab('settings')}/>}
      {tab === 'collection' && store && <Collection store={store} busy={busy} onSave={commit}/>}
      {tab === 'settings' && <div className="settings-grid">
        <section className="panel language-panel"><h2>{t('Language')}</h2><p className="muted">{t('Choose English or Traditional Chinese (Hong Kong). This device remembers your choice.')}</p>
          <label>{t('Display language')}<select value={locale} disabled={languageBusy} onChange={e => {
            const next = e.target.value;
            if (!isLocale(next)) { setError(new AppError('Unsupported saved language setting.')); return; }
            setError(null);
            void safely(() => changeLanguage(next));
          }}><option value="en">{localeNames.en}</option><option value="zh-HK">{localeNames['zh-HK']}</option></select></label>
          <p className="footnote">{t('Blade labels change language; saved part names and product numbers stay unchanged. New Gemini replies use the selected language.')}</p>
        </section>
        <section className="panel"><div className="eyebrow"><Sparkles size={15}/>{t('PERSONAL GEMINI')}</div><h2>{t('Connect your own coach')}</h2><p className="muted">{t('Use a Google AI Studio API key, not your Gemini app login. API access and billing are separate from a Gemini subscription.')}</p><label>{t('Gemini API key')}<input type="password" autoComplete="off" spellCheck={false} value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder={t('Enter your personal API key')}/></label><label>{t('Model ID')}<input value={model} onChange={e => setModel(e.target.value)} placeholder="gemini-2.5-flash"/></label><p className="notice"><ShieldCheck size={18}/>{t('Your key lives in memory only and clears when the app reloads or closes. Use a restricted personal key; it is not secure against a compromised device or injected script.')}</p><button className="button secondary" onClick={() => { setApiKey(''); setNotice('Gemini key cleared from this session.'); }}>{t('Clear key')}</button><a className="source-link" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">{t('Get a key in Google AI Studio')} <ArrowUpRight size={15}/></a><p className="footnote">{t('Requests use a fixed prompt, temperature 0.2 and validated JSON output. AI results can still vary. Changing the model may affect availability, cost and consistency.')}</p></section>
        <section className="panel"><div className="eyebrow"><ShieldCheck size={15}/>{t('LOCAL DATA')}</div><h2>{t('Keep your journal safe')}</h2><p className="muted">{t('Battles and catalogue entries stay on this device. Export a backup before reinstalling, clearing browser storage, or moving to a new phone.')}</p><div className="backup-summary"><span>{t('{count} battles', { count: store?.battles.length ?? '--' })}</span><span>{t('{count} setups', { count: store?.products.length ?? '--' })}</span><span>{t('{count} individual parts', { count: store?.parts.length ?? '--' })}</span></div><div className="backup-actions"><button className="button secondary" disabled={!store || busy} onClick={() => void safely(async () => { if (store) await exportBackup(store, locale); })}><Download size={18}/>{t('Export backup')}</button><button className="button secondary" disabled={busy} onClick={() => importInput.current?.click()}><Upload size={18}/>{t('Restore backup')}</button></div><input ref={importInput} className="visually-hidden" type="file" accept=".json,application/json" aria-label={t('Import backup file')} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void safely(() => importFile(file)); }}/><p className="footnote">{t('Backups contain your battles and catalogue, never your Gemini key. Restore replaces all local records after confirmation.')}</p><hr/><button className="danger-button" disabled={busy} onClick={() => setConfirm({ title: 'Reset all local data?', text: { key: 'This deletes your battles, sets and individual parts. Your collection will be empty. Export a backup first. This cannot be undone.' }, action: async () => { await commit(freshStore()); setNotice('Local data reset. Your collection is empty.'); } })}><Trash2 size={17}/>{t('Reset local data')}</button></section>
        <section className="panel methodology"><h2>{t('How your stats work')}</h2><p>{t('Each record represents one battle, not a multi-point match. Standard finish points are spin 1, over 2, burst 2 and extreme 3. Points do not weight the win rate.')}</p><p>{t('A setup is the full blade + ratchet + bit combination. Case and extra whitespace are normalised, but regional aliases are not. Draws have no finish and are excluded from the win-rate denominator.')}</p><p>{t('Each distinct combination of CX blade units has its own statistics. Older CX records without details stay separate.')}</p><p>{t('Underperforming setups have at least 5 wins/losses and fewer than 50% wins. Finish patterns describe how you lost; they cannot establish that a particular part caused a loss.')}</p></section></div>}
      </>}
      <footer className="page-footer"><Crosshair size={14}/><span>{t('Built for the next launch.')}</span><span>{t('BBX COUNTER / PERSONAL JOURNAL')}</span></footer>
      </div>
    </main>
    <nav className="bottom-nav" aria-label={t('Mobile navigation')}>{navigation.map(item => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><item.icon size={21}/><span>{t(item.id === 'collection' ? 'Collection' : item.id === 'coach' ? 'Coach' : item.label)}</span></button>)}</nav>
    {editor !== undefined && store && <BattleEditor initial={editor} products={catalogue.products} parts={catalogue.parts} busy={busy} onClose={() => setEditor(undefined)} onSave={async battle => { await commit({ ...store, battles: editor ? store.battles.map(b => b.id === battle.id ? battle : b) : [...store.battles, battle] }); setEditor(undefined); setNotice('Battle saved. Your setup statistics are up to date.'); }}/>}
    {confirm && <Dialog title={t(confirm.title)} onClose={() => { if (!busy) setConfirm(null); }}><p>{t(confirm.text.key, confirm.text.values)}</p><div className="dialog-actions"><button className="button secondary" disabled={busy} onClick={() => setConfirm(null)}>{t('Cancel')}</button><button className="button danger" disabled={busy} onClick={() => void safely(async () => { await confirm.action(); setConfirm(null); })}>{t(busy ? 'Saving...' : 'Confirm')}</button></div></Dialog>}
  </div>;
}
