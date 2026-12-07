import { cxUnitTypes, normalize, setupLabel, type Setup } from './domain';
import { AppError, partLabels, translate, type Locale } from './i18n';

type BladeSystem = 'standard' | 'cx' | 'integrated';
export interface Blade {
  name: string;
  zhHK: string;
  products: string[];
  system: BladeSystem;
  sourcePath?: string;
}

function blade(name: string, zhHK: string, products: string, system: BladeSystem = 'standard', sourcePath?: string): Blade {
  return { name, zhHK, products: products ? products.split(' ') : [], system, ...(sourcePath ? { sourcePath } : {}) };
}

// Release membership: Takara Tomy lineup and BeyXBuild box contents, checked 2026-12-07.
// Booster suffixes identify individual pulls; use the box number if all pulls differ only by colour.
export const blades: Blade[] = [
  blade('Dran Sword', '翔龍神劍', 'BX-01 BX-07 BX-14-03 BX-17 BX-22'),
  blade('Hells Scythe', '惡魔紅鐮', 'BX-02 BX-08 BX-14-04 BX-48-04'),
  blade('Wizard Arrow', '魔導箭矢', 'BX-03 BX-05 BX-08 BX-14-06 BX-17 BX-21 BX-24-06'),
  blade('Knight Shield', '騎士護盾', 'BX-04 BX-06 BX-08 BX-14-05 BX-20'),
  blade('Knight Lance', '騎士長矛', 'BX-13 BX-21 BX-24-03'),
  blade('Shark Edge', '鮫鯊鋒刃', 'BX-14-01 BX-14-02 BX-20 BX-31-05 BX-48-02'),
  blade('Leon Claw', '雄獅利爪', 'BX-15 BX-24-05 UX-12-04'),
  blade('Viper Tail', '毒蛇尾鞭', 'BX-16-01 BX-16-02 BX-16-03 BX-24-04 BX-35-06'),
  blade('Rhino Horn', '犀牛尖角', 'BX-19 BX-31-06'),
  blade('Dran Dagger', '翔龍短劍', 'BX-20 BX-31-04 UX-18-05'),
  blade('Hells Chain', '惡魔鎖鏈', 'BX-21 BX-31-03'),
  blade('Phoenix Wing', '鳳凰飛翼', 'BX-23 BX-35-05'),
  blade('Wyvern Gale', '飛龍疾風', 'BX-24-01 BX-24-02 UX-07 UX-12-06'),
  blade('Unicorn Sting', '獨角獸毒針', 'BX-26 BX-35-03'),
  blade('Sphinx Cowl', '獅身人面罩', 'BX-27-01 BX-27-02 BX-27-03 UX-07'),
  blade('Tyranno Beat', '暴龍重擊', 'BX-31-01 BX-31-02 UX-10 CX-17-05'),
  blade('Weiss Tiger', '白虎利牙', 'BX-33 UX-18-06'),
  blade('Cobalt Dragoon', '鈷藍青龍', 'BX-34 BX-48-01 CX-08-06'),
  blade('Black Shell', '玄武黑殼', 'BX-35-01 BX-35-02 CX-08-05'),
  blade('Whale Wave', '巨鯨浪潮', 'BX-36-01 BX-36-02 BX-36-03 CX-05-06'),
  blade('Bear Scratch', '巨熊利爪', 'BX-37'),
  blade('Crimson Garuda', '緋紅迦樓羅', 'BX-38 CX-17-06'),
  blade('Shelter Drake', '守護巨龍', 'BX-39-01 BX-39-02 BX-39-03'),
  blade('Tricera Press', '三角龍重壓', 'BX-44'),
  blade('Samurai Calibur', '武士聖劍', 'BX-45'),
  blade('Cobalt Drake', '鈷藍巨龍', 'BX-46'),
  blade('Goat Tackle', '山羊衝撞', 'BX-46'),
  blade('Mammoth Tusk', '猛獁象牙', 'BX-48-03'),
  blade('Dran Strike', '翔龍突擊', 'BX-49'),
  blade('Heavens Ring', '天堂光環', 'BX-50-01 BX-50-02'),
  blade('Ghost Circle', '幽靈圓環', 'UX-12-01 UX-12-02 BX-50-04'),
  blade('Wolf Flame D', '蒼狼烈焰 D', 'BX-50-05', 'cx'),
  blade('Cerberus Reaper B', '地獄犬死神 B', 'BX-50-06', 'cx'),
  blade('Luster Dragoon', '輝耀青龍', 'BX-52'),
  blade('Aero Pegasus', '空力天馬', 'BX-53'),
  blade('Wizard Arrow Version 2.0', '魔導箭矢 V2', 'BX-53'),
  blade('Knight Shield Version 2.0', '騎士護盾 V2', 'BX-53'),
  blade('Sieg Superion', '凱旋許珀里翁', 'BX-54'),
  blade('Dran Brave S', '翔龍勇者 S', 'CX-01 CX-04', 'cx'),
  blade('Wizard Arc R', '魔導圓弧 R', 'CX-02', 'cx'),
  blade('Perseus Dark B', '珀爾修斯暗影 B', 'CX-03 CX-04', 'cx'),
  blade('Hells Reaper T', '惡魔死神 T', 'CX-05-01', 'cx'),
  blade('Rhino Reaper C', '犀牛死神 C', 'CX-05-02', 'cx'),
  blade('Hells Arc T', '惡魔圓弧 T', 'CX-05-03', 'cx'),
  blade('Fox Brush J', '妖狐尾筆 J', 'CX-06-01 CX-06-02 CX-06-03', 'cx'),
  blade('Pegasus Blast A', '天馬爆擊 A', 'CX-07', 'cx'),
  blade('Cerberus Flame W', '地獄犬烈焰 W', 'CX-08-01', 'cx'),
  blade('Whale Flame M', '巨鯨烈焰 M', 'CX-08-02', 'cx'),
  blade('Cerberus Dark W', '地獄犬暗影 W', 'CX-08-03', 'cx'),
  blade('Sol Eclipse D', '太陽日蝕 D', 'CX-09', 'cx'),
  blade('Wolf Hunt F', '蒼狼狩獵 F', 'CX-10', 'cx'),
  blade('Emperor Might H', '帝王威力 H', 'CX-11', 'cx'),
  blade('Shark Gill', '鮫鯊銳鰓', 'CX-11'),
  blade('Phoenix Flare Z', '鳳凰耀焰 Z', 'CX-12', 'cx'),
  blade('Bahamut Blitz BK', '巴哈姆特閃擊 BK', 'CX-13 CX-16', 'cx'),
  blade('Knight Fortress GV', '騎士堡壘 GV', 'CX-14', 'cx'),
  blade('Ragna Rage FE', '諸神狂怒 FE', 'CX-15', 'cx'),
  blade('Unicorn Delta PO', '獨角獸三角 PO', 'CX-17-01 CX-17-02', 'cx'),
  blade('Brachio Whip OW', '腕龍長鞭 OW', 'CX-18', 'cx'),
  blade('Croco Tread TQ', '鱷魚戰紋 TQ', 'CX-19', 'cx'),
  blade('Phoenix Force WH', '鳳凰力量 WH', 'CX-20', 'cx'),
  blade('Hells Scythe Version 2.0', '惡魔紅鐮 V2', 'CX-20'),
  blade('Dran Buster', '翔龍破壞', 'UX-01 UX-04 BX-48-05 CX-08-04'),
  blade('Hells Hammer', '惡魔重鎚', 'UX-02 UX-10 CX-17-04'),
  blade('Wizard Rod', '魔導神杖', 'UX-03 UX-04 BX-35-04 CX-20'),
  blade('Shinobi Shadow', '忍者暗影', 'UX-05-01 UX-05-02 UX-05-03 UX-12-03'),
  blade('Leon Crest', '雄獅冠冕', 'UX-06 CX-05-04'),
  blade('Phoenix Rudder', '鳳凰舵翼', 'UX-07 CX-05-05'),
  blade('Silver Wolf', '霜輝銀狼', 'UX-08 UX-21'),
  blade('Samurai Saber', '武士軍刀', 'UX-09 CX-17-03'),
  blade('Knight Mail', '騎士鎧甲', 'UX-10'),
  blade('Ptera Swing', '翼龍擺擊', 'UX-10'),
  blade('Impact Drake', '衝擊巨龍', 'UX-11 BX-50-03'),
  blade('Phoenix Feather', '鳳凰羽翼', 'UX-12-05'),
  blade('Golem Rock', '巨像岩石', 'UX-13 CX-11'),
  blade('Scorpio Spear', '天蠍長槍', 'UX-14'),
  blade('Shark Scale', '鮫鯊狂鱗', 'UX-15 CX-20'),
  blade('Tyranno Roar', '暴龍咆哮', 'UX-15'),
  blade('Hells Brave J', '惡魔勇者 J', 'UX-15', 'cx'),
  blade('Clock Mirage', '時鐘幻影', 'UX-16'),
  blade('Meteor Dragoon', '流星青龍', 'UX-17'),
  blade('Mummy Curse', '木乃伊詛咒', 'UX-18-01 UX-18-02'),
  blade('Pegasus Brush M', '天馬尾筆 M', 'UX-18-03', 'cx'),
  blade('Sol Brave C', '太陽勇者 C', 'UX-18-04', 'cx'),
  blade('Bullet Griffon', '子彈獅鷲', 'UX-19', 'integrated'),
  blade('Glory Valkyrie', '榮耀女武神', 'UX-20', 'integrated'),
  // Keep the unspecific name for older records, but do not offer it as a new selection.
  blade('Hells Nether', '惡魔幽冥', '', 'integrated'),
  blade('Hells Nether (Normal Mode)', '惡魔幽冥（一般模式）', 'UX-21', 'integrated'),
  blade('Hells Nether (Low Mode)', '惡魔幽冥（低位模式）', 'UX-21', 'integrated'),
  blade('Wyvern Hover', '飛龍颶風', 'UX-21'),
  blade('Dranzer Spiral', '朱雀螺旋', 'BX-00', 'standard', 'bx00-ds'),
  blade('Driger Slash', '白虎斬擊', 'BX-00', 'standard', 'bx00-drs'),
  blade('Lightning L-Drago (Upper Type)', '雷霆天龍（上擊型）', 'BX-00', 'standard', 'bx00-ld'),
  blade('Lightning L-Drago (Rapid Hit Type)', '雷霆天龍（連打型）', 'BX-00', 'standard', 'bx00-ld'),
  blade('Draciel Shield', '玄武護盾', 'BX-00', 'standard', 'bx00-drsh'),
  blade('Xeno Xcalibur', '異界聖劍', 'BX-00', 'standard', 'bx00-xc'),
  blade('Rock Leone', '岩石雄獅', 'BX-00', 'standard', 'bx00-rl'),
  blade('Dragoon Storm', '青龍風暴', 'BX-00', 'standard', 'bx00-drgs'),
  blade('Storm Spriggan', '風暴巨神', 'BX-00', 'standard', 'bx00-ss'),
  blade('Storm Pegasis', '風暴天馬', 'BX-00', 'standard', 'bx00-sp'),
];

export interface BladeOption {
  key: string;
  blade: string;
  productId: string;
  source: string;
}

export const bladeOptions: BladeOption[] = blades.flatMap(item => item.products.map(productId => ({
  key: `${productId}:${item.name}`,
  blade: item.name,
  productId,
  source: `https://beyblade.takaratomy.co.jp/english/beyblade-x/lineup/${item.sourcePath ?? productId.slice(0, 5).toLowerCase().replace('-', '')}.html`,
}))).sort((a, b) => a.productId.localeCompare(b.productId) || a.blade.localeCompare(b.blade));

const bladesByName = new Map(blades.map(item => [normalize(item.name), item]));
export const findBlade = (name: string) => bladesByName.get(normalize(name));
export function bladeName(name: string, locale: Locale): string {
  const item = findBlade(name);
  return item && locale === 'zh-HK' ? `${item.zhHK} (${item.name})` : name;
}
export function bladeLabel(setup: Pick<Setup, 'blade' | 'bladeProductId'>, locale: Locale): string {
  return `${setup.bladeProductId ? `[${setup.bladeProductId}] ` : ''}${bladeName(setup.blade, locale)}`;
}
export const optionLabel = (option: BladeOption, locale: Locale) => bladeLabel({ blade: option.blade, bladeProductId: option.productId }, locale);
export const matchesBlade = (option: BladeOption, query: string) => normalize(optionLabel(option, 'zh-HK')).includes(normalize(query));

export const INTEGRATED_RATCHET = 'Integrated';
export const hasIntegratedBlade = (name: string) => findBlade(name)?.system === 'integrated';
export const hasIntegratedBit = (name: string) => ['tr', 'op'].includes(normalize(name));
export const integratedRatchet = (setup: Setup) => hasIntegratedBlade(setup.blade) || hasIntegratedBit(setup.bit);
export const supportsCoaching = (setup: Setup) => (Boolean(setup.cx) || findBlade(setup.blade)?.system !== 'cx')
  && !integratedRatchet(setup) && normalize(setup.ratchet) !== normalize(INTEGRATED_RATCHET);

export function changePart(setup: Setup, part: 'blade' | 'ratchet' | 'bit', value: string, productId?: string): Setup {
  const next = { ...setup, [part]: value };
  if (part === 'blade') {
    if (normalize(value) !== normalize(setup.blade)) delete next.cx;
    delete next.bladeProductId;
    if (productId) next.bladeProductId = productId;
  }
  if (integratedRatchet(next)) next.ratchet = INTEGRATED_RATCHET;
  else if (normalize(setup.ratchet) === normalize(INTEGRATED_RATCHET) && part !== 'ratchet') next.ratchet = '';
  return next;
}

export function prepareSetup(setup: Setup): Setup {
  if (hasIntegratedBlade(setup.blade) && hasIntegratedBit(setup.bit)) throw new AppError('An integrated blade cannot use a ratchet-integrated bit.');
  return integratedRatchet(setup) ? { ...setup, ratchet: INTEGRATED_RATCHET } : setup;
}

export function displaySetup(setup: Setup, locale: Locale, includeProduct = true): string {
  const name = displayAssembly(setup, locale, includeProduct);
  const ratchet = setup.ratchet === INTEGRATED_RATCHET ? translate(locale, 'Integrated ratchet') : setup.ratchet;
  return `${name} / ${ratchet} / ${setup.bit}`;
}

export function displayAssembly(setup: Pick<Setup, 'blade' | 'bladeProductId' | 'cx'>, locale: Locale, includeProduct = false): string {
  const name = includeProduct ? bladeLabel(setup, locale) : bladeName(setup.blade, locale);
  if (!setup.cx) return name;
  const cx = setup.cx;
  return `${name} (${cxUnitTypes.flatMap(part => cx[part] ? [`${translate(locale, partLabels[part])}: ${cx[part]}`] : []).join(', ')})`;
}

export const setupSearchText = (setup: Setup) => `${setupLabel(setup)} ${displaySetup(setup, 'en')} ${displaySetup(setup, 'zh-HK')}`;
