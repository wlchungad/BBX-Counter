import { z } from 'zod';

export type Locale = 'en' | 'zh-HK';
export const localeNames: Record<Locale, string> = {
  en: 'English',
  'zh-HK': '繁體中文（香港）',
};

export const zhHK = {
  'Overview': '總覽',
  'Battle log': '對戰紀錄',
  'Performance': '表現統計',
  'My collection': '我的收藏',
  'Settings': '設定',
  'Settings & backups': '設定與備份',
  'Collection': '收藏',
  'Close dialog': '關閉對話框',
  'blade': '鋼刃（Blade）',
  'ratchet': '棘輪（Ratchet）',
  'bit': '軸心（Bit）',
  'e.g. Dran Sword': '例如：Dran Sword',
  'Search blade catalogue': '搜尋鋼刃目錄',
  'Product number, English or Chinese name': '產品編號、英文或中文名稱',
  'Choose a blade': '選擇鋼刃',
  'Custom / not listed': '自訂／目錄未列出',
  'Custom blade name': '自訂鋼刃名稱',
  'Product number (optional)': '產品編號（選填）',
  'No matching blades. Try another name or enter a custom blade.': '找不到相符的鋼刃。請嘗試其他名稱，或輸入自訂鋼刃。',
  'Integrated ratchet': '一體式棘輪',
  'This part includes its ratchet. No separate ratchet is recorded.': '此零件包含一體式棘輪，毋須另行記錄棘輪。',
  'An integrated blade cannot use a ratchet-integrated bit.': '棘輪一體式鋼刃不能配搭棘輪一體式軸心。',
  'Product numbers identify blade sources, not ownership. Random boosters contain one outcome, not all listed blades.': '產品編號用於記錄鋼刃來源，並不代表已擁有。隨機強化陀螺只包含其中一款，而非所有列出的鋼刃。',
  'CX and integrated setups support logging and statistics, but not automated part suggestions.': 'CX 及一體式配搭支援對戰記錄及統計，但暫不支援自動零件建議。',
  'The blade picker includes released Takara Tomy BX/UX/CX retail blades through 7 December 2026. Your collection and the reference catalogue are separate; no new parts are marked as owned.': '鋼刃選單包含截至 2026 年 12 月 7 日已發售的 Takara Tomy BX／UX／CX 零售鋼刃。收藏及參考目錄分開管理，不會自動將新增零件標示為已擁有。',
  'Edit battle': '編輯對戰',
  'Record a battle': '記錄對戰',
  'One battle. Two setups. Every result counts.': '一場對戰，兩款配搭。每個結果都值得記錄。',
  'My Beyblade': '我的爆旋陀螺',
  "Opponent's Beyblade": '對手的爆旋陀螺',
  'My result': '我的賽果',
  'Win': '勝出',
  'Loss': '落敗',
  'Draw': '平手',
  'win': '勝出',
  'loss': '落敗',
  'draw': '平手',
  'W': '勝',
  'L': '負',
  'D': '和',
  'How did the winner finish?': '勝方以甚麼方式獲勝？',
  'Spin finish': '停轉勝出（Spin Finish）',
  'Over finish': '出界勝出（Over  Finish）',
  'Extreme finish': '極限勝出（Extreme Finish）',
  'Burst finish': '爆裂勝出（Burst  Finish）',
  'Save battle': '儲存對戰',
  'vs. {setup}': '對手：{setup}',
  'No finish': '沒有勝出方式',
  'Edit battle {setup}': '編輯對戰：{setup}',
  'Delete battle {setup}': '刪除對戰：{setup}',
  '{count} decisive': '{count} 場分出勝負',
  'Choose a setup': '選擇配搭',
  'Win rate': '勝率',
  'Decisive battles': '分出勝負的對戰',
  'Your parts, connected': '管理你的零件與套裝',
  'Mark owned sets, or add a verified standard three-part BX/UX set.': '標示已擁有的套裝，或加入已核實、採用標準三件式結構的 BX/UX 套裝。',
  'Add set': '新增套裝',
  'Add part': '新增零件',
  'Lock Chip': '鎖定晶片（Lock Chip）',
  'Main / Metal Blade': '主鋼刃／金屬刃（Main / Metal Blade）',
  'Assist Blade': '輔助刃（Assist Blade）',
  'Over Blade': '外覆刃（Over Blade）',
  'CX blade units': 'CX 鋼刃零件',
  'Optional': '選填',
  'Use stock CX details': '填入原裝 CX 零件',
  'Add CX blade details': '加入 CX 鋼刃零件資料',
  'Remove CX blade details': '移除 CX 鋼刃零件資料',
  'Add CX blade details before saving.': '請先加入 CX 鋼刃零件資料，再儲存。',
  'Customize CX blade': '自訂 CX 鋼刃',
  'Save as a new setup. The original collection entry stays unchanged.': '另存為新配搭，原有收藏項目不會更改。',
  'Save custom CX setup': '儲存自訂 CX 配搭',
  'Load a saved CX setup': '載入已儲存的 CX 配搭',
  'Saved CX setup': '已儲存的 CX 配搭',
  'Each distinct combination of CX blade units has its own statistics. Older CX records without details stay separate.': '不同 CX 鋼刃零件組合會獨立統計。未有零件資料的舊 CX 紀錄會分開計算。',
  'Save part': '儲存零件',
  'Individual part': '單獨零件',
  'Part type': '零件類型',
  'Part name': '零件名稱',
  'Custom part name': '自訂零件名稱',
  'Choose a part': '選擇零件',
  'Search sets': '搜尋套裝',
  'Search parts': '搜尋零件',
  'Choose a set or booster outcome.': '選擇套裝或抽中的款式。',
  'Add the sets and individual parts you own.': '加入你已擁有的套裝及單獨購買的零件。',
  'Your collection is empty': '你的收藏暫時沒有任何零件',
  'Add a set or a separately purchased blade, ratchet or bit.': '加入套裝，或單獨購買的鋼刃、棘輪或軸心。',
  'The reference catalogue is separate from your collection. Only items you add are marked as owned.': '參考目錄與你的收藏分開管理。只有你加入的項目才會標示為已擁有。',
  'Fixed sets add all included parts. For a random booster, choose the outcome you received.': '固定套裝會一次加入所有附帶零件。隨機強化陀螺則請選擇你實際抽中的款式。',
  'Only this booster outcome will be added.': '只會加入此款隨機強化陀螺的零件。',
  'Only this part is added. No complete Beyblade or source set is assumed.': '只會加入此零件，不會假設你擁有完整陀螺或來源套裝。',
  'These parts are already in your collection.': '你的收藏已有這些零件。',
  'A saved entry uses this ID with different parts.': '已儲存的項目使用相同編號，但零件內容不同。',
  'Remove from collection': '從收藏移除',
  'Remove {name}? Battle records will not change.': '移除 {name}？對戰紀錄不會更改。',
  '{count} individual parts': '{count} 個單獨零件',
  'Replace local data with {battles} battles, {sets} setup entries and {parts} individual parts? Export your current data first; this cannot be undone.': '以 {battles} 場對戰、{sets} 款配搭及 {parts} 個單獨零件取代本機資料？請先匯出現有資料，此操作無法復原。',
  'This deletes your battles, sets and individual parts. Your collection will be empty. Export a backup first. This cannot be undone.': '這會刪除你的對戰、套裝及單獨零件，收藏將變為空白。請先匯出備份，此操作無法復原。',
  'Local data reset. Your collection is empty.': '已重設本機資料，收藏現時為空白。',
  'The starter catalogue uses Takara Tomy set IDs, not Hasbro equivalents. It is not a complete release list. Names and aliases are not automatically merged.': '初始目錄使用 Takara Tomy 套裝編號，並非 Hasbro 對應產品。目錄並不完整，也不會自動合併不同名稱。',
  'Owned': '已擁有',
  'Mark owned': '標示已擁有',
  'Product source': '產品資料來源',
  'User-entered set / source not supplied': '使用者新增套裝／未提供資料來源',
  'Add a set to the catalogue': '將套裝加入目錄',
  'Set ID': '套裝編號',
  'e.g. BX-23': '例如：BX-23',
  'Set name': '套裝名稱',
  'Product name': '產品名稱',
  'Included parts': '包含的零件',
  'Official source URL (optional)': '官方資料網址（選填）',
  'Add one verified setup per entry. For decks or random boosters, use a unique ID for each setup you own.': '每筆資料只加入一款已核實的配搭。組合套裝或隨機強化陀螺，請為每款已擁有的配搭使用獨立編號。',
  'Save set': '儲存套裝',
  'A little data. A better battle.': '多一點數據，對戰更有把握。',
  'Every battle tells you something.': '每場對戰都有值得了解的地方。',
  'Find the next move for your combo.': '找出配搭的下一個改進方向。',
  'Build your personal parts catalogue.': '建立你的個人零件目錄。',
  'Your data. Your control.': '你的數據，由你掌握。',
  'Understand what works for your battles.': '了解哪些配搭適合你的對戰。',
  'Attack': '攻擊型',
  'Defence': '防守型',
  'Stamina': '持久型',
  'Balanced': '平衡型',
  'Unclassified': '未分類',
  'Automatic': '自動',
  'Category': '類別',
  'Win rate by playstyle': '按玩法類型劃分的勝率',
  'Playstyle is inferred from the selected bit. Draws are excluded from the win-rate calculation.': '系統會按所選軸心推斷玩法類型。平手不計算在勝率內。',
  'Win rate by blade': '按鋼刃劃分的勝率',
  'Blades are grouped by their recorded name. Hells Nether modes are grouped together.': '鋼刃按紀錄名稱分組；惡魔幽冥的一般模式及低位模式會合併計算。',
  'Bit playstyle mapping': '軸心玩法類型設定',
  'Change the automatic bit classification. Your choices are saved with this device and included in backups.': '你可以更改軸心的自動分類。設定會儲存在此裝置，並包含於備份。',
  'Bit classifications will appear after you record battles.': '記錄對戰後，這裏會顯示軸心分類。',
  'No performance data yet': '暫時沒有表現統計',
  'Record a battle to see win rates by playstyle and blade.': '記錄對戰後，即可查看各玩法類型及鋼刃的勝率。',
  '{count} battles use unclassified bits and are not included above.': '{count} 場對戰使用未分類軸心，不會納入以上統計。',
  'PERFORMANCE SUMMARY': '表現統計',
  'Find your patterns.': '找出表現規律。',
  'Review local win rates by playstyle and blade.': '查看本機計算的玩法類型及鋼刃勝率。',
  'View performance': '查看表現統計',
  'THE BATTLE JOURNAL': '你的對戰日誌',
  'YOUR WORKSPACE': '你的工作區',
  'Main navigation': '主要導覽',
  'Made for your battles.': '為你的每場對戰而設。',
  'Saved on your device.': '資料儲存在你的裝置。',
  'Ready for your next launch.': '隨時準備再次發射。',
  'LOCAL-FIRST': '以本機儲存為主',
  'Beyblade X analyser': 'Beyblade X 分析工具',
  'Personal workspace': '個人工作區',
  'Workspace': '工作區',
  'On-device storage': '本機儲存',
  'LET IT RIP. MAKE IT COUNT.': '全力發射，記錄每一戰。',
  'Battle overview': '對戰總覽',
  'Record battle': '記錄對戰',
  'Dismiss error': '關閉錯誤訊息',
  'Dismiss notice': '關閉通知',
  'Opening your battle journal': '正在開啟對戰日誌',
  'Loading data from this device.': '正在讀取裝置上的資料。',
  'YOUR NEXT WIN STARTS HERE': '從這裏邁向下一場勝利',
  'Know your combo.': '了解你的配搭。',
  'Own the arena.': '掌握對戰節奏。',
  'Track your battles, discover what works,': '記錄對戰，找出有效的配搭，',
  'and give every launch a purpose.': '讓每次發射都有目標。',
  'Log your next battle': '記錄下一場對戰',
  'TRACK. LEARN. EVOLVE.': '記錄．學習．進步。',
  'Total battles': '對戰總數',
  'Your journey so far': '你的累積對戰紀錄',
  'Overall win rate': '整體勝率',
  '{count} wins': '{count} 場勝出',
  'in {count} decisive battles': '／{count} 場分出勝負的對戰',
  'Setups tested': '已測試配搭',
  'Blade + ratchet + bit': '鋼刃 + 棘輪 + 軸心',
  'Top setup': '最佳配搭',
  'Not enough data': '數據不足',
  '{rate} wins': '勝率 {rate}',
  'Requires 5 decisive battles': '需要 5 場分出勝負的對戰',
  'Setup performance': '配搭表現',
  'Find your most reliable combination.': '找出表現最穩定的配搭。',
  '{count} setups': '{count} 款配搭',
  'Meet your first winning combo': '找出你的第一款致勝配搭',
  "Record a battle to see each setup's win rate and finish patterns.": '記錄對戰後，即可查看各款配搭的勝率及勝負方式。',
  'Record your first battle': '記錄第一場對戰',
  'View all setups': '查看所有配搭',
  'Win rate = wins / (wins + losses). Draws are excluded.': '勝率 = 勝出次數 ÷（勝出次數 + 落敗次數）。平手不計算在內。',
  'Recent form': '近期表現',
  'Last 10 battles': '最近 10 場對戰',
  'A fresh starting line': '從新的一戰開始',
  'Your last 10 battle outcomes will appear here.': '這裏會顯示最近 10 場對戰的結果。',
  'Recent battles': '最近對戰',
  'The story behind your stats.': '查看統計背後的每場對戰。',
  'View battle log': '查看對戰紀錄',
  'No battles yet. Your arena is waiting.': '尚未有對戰紀錄，開始你的第一場對戰吧。',
  'All setup statistics': '所有配搭統計',
  'No setups tested yet': '尚未測試任何配搭',
  'Start recording battles to compare your combinations.': '開始記錄對戰，比較不同配搭。',
  'Battle history': '對戰紀錄',
  '{count} records': '{count} 筆紀錄',
  'Search battle setups': '搜尋對戰配搭',
  "Search my or opponent's setup...": '搜尋我的配搭或對手配搭⋯',
  'Filter result': '篩選賽果',
  'All results': '所有賽果',
  'Wins': '勝出',
  'Losses': '落敗',
  'Draws': '平手',
  'No battles to show': '沒有可顯示的對戰',
  'Try a different search or result filter.': '請嘗試其他搜尋字詞或賽果篩選條件。',
  'Record your first battle to begin your journal.': '記錄第一場對戰，開始你的日誌。',
  'LOCAL DATA': '本機資料',
  'Keep your journal safe': '妥善保管你的日誌',
  'Battles and catalogue entries stay on this device. Export a backup before reinstalling, clearing browser storage, or moving to a new phone.': '對戰及目錄資料儲存在此裝置。重新安裝、清除瀏覽器儲存空間或更換手機前，請先匯出備份。',
  '{count} battles': '{count} 場對戰',
  '{count} sets': '{count} 個套裝',
  'Export backup': '匯出備份',
  'Restore backup': '還原備份',
  'Import backup file': '匯入備份檔案',
  'Backups contain your battles and catalogue. Restore replaces all local records after confirmation.': '備份包含對戰及目錄資料。確認還原後，所有本機紀錄都會被取代。',
  'Reset local data': '重設本機資料',
  'How your stats work': '統計計算方式',
  'Each record represents one battle, not a multi-point match. Standard finish points are spin 1, over 2, burst 2 and extreme 3. Points do not weight the win rate.': '每筆紀錄代表一場對戰，而非多局計分的比賽。標準分數為停轉 1 分、出界 2 分、爆裂 2 分及極限 3 分。勝率不按分數加權。',
  'A setup is the full blade + ratchet + bit combination. Case and extra whitespace are normalised, but regional aliases are not. Draws have no finish and are excluded from the win-rate denominator.': '配搭由鋼刃、棘輪及軸心組成。系統會忽略大小寫及多餘空格，但不會合併地區別名。平手沒有勝出方式，也不計入勝率分母。',
  'Recorded results show performance patterns. They do not prove that a specific part caused a result.': '紀錄只反映表現規律，不能證明某個零件導致特定賽果。',
  'Built for the next launch.': '為下一次發射做好準備。',
  'BBX COUNTER / PERSONAL JOURNAL': 'BBX COUNTER／個人日誌',
  'Mobile navigation': '手機導覽',
  'Cancel': '取消',
  'Saving...': '正在儲存⋯',
  'Confirm': '確認',
  'Delete this battle?': '刪除此場對戰？',
  '{mine} vs. {opponent}. Your setup statistics will update. This cannot be undone.': '{mine} 對 {opponent}。配搭統計會隨之更新。此操作無法復原。',
  'Restore this backup?': '還原此備份？',
  'Replace local data with {battles} battles and {sets} sets? Export your current data first; this cannot be undone.': '以 {battles} 場對戰及 {sets} 個套裝取代本機資料？請先匯出現有資料，此操作無法復原。',
  'Reset all local data?': '重設所有本機資料？',
  'This deletes your battle journal and custom sets, and restores the starter catalogue. Export a backup first. This cannot be undone.': '這會刪除你的對戰日誌及自訂套裝，並還原初始目錄。請先匯出備份。此操作無法復原。',
  'Backup restored successfully.': '已成功還原備份。',
  'Local data reset. Starter catalogue restored.': '已重設本機資料，並還原初始目錄。',
  'Battle saved. Your setup statistics are up to date.': '已儲存對戰，配搭統計已更新。',
  'Language': '語言',
  'Display language': '顯示語言',
  'Choose English or Traditional Chinese (Hong Kong). This device remembers your choice.': '選擇英文或繁體中文（香港）。此裝置會記住你的選擇。',
  'Blade labels change language; saved part names and product numbers stay unchanged.': '鋼刃顯示名稱會隨語言改變，但已儲存的零件名稱及產品編號保持不變。',
  'Could not load the language setting. Your device language is being used.': '無法讀取語言設定，現正使用裝置語言。',
  'Could not save the language setting. Your previous language is unchanged.': '無法儲存語言設定，原有語言保持不變。',
  'Unsupported saved language setting.': '已儲存的語言設定不受支援。',
  'Something went wrong. Please try again.': '發生錯誤，請重試。',
  'Operation failed: {detail}': '操作失敗：{detail}',
  'Invalid JSON data. Select a valid backup file.': 'JSON 資料無效。請選擇有效的備份檔案。',
  'Invalid value. Check the required fields, format and limits.': '資料無效。請檢查必填欄位、格式及限制。',
  'A decisive battle needs a finish; a draw has no finish.': '分出勝負的對戰必須有勝出方式；平手則不能有勝出方式。',
  'Use an HTTPS source URL.': '請使用 HTTPS 資料來源網址。',
  'Duplicate IDs are not allowed.': '編號不可重複。',
  'That set ID already exists.': '此套裝編號已存在。',
  'A save is already in progress. Please wait.': '正在儲存資料，請稍候。',
  'Local data is unavailable.': '無法取得本機資料。',
  'Backup is too large. Maximum size is 10 MB.': '備份檔案過大，上限為 10 MB。',
  'Saved data could not be read. Nothing was overwritten. Restore a valid backup or explicitly reset local data in Settings.': '無法讀取已儲存的資料，原有資料未被覆寫。請還原有效備份，或在設定中重設本機資料。',
  'BBX Counter backup': 'BBX Counter 備份',
  'Catalogue': '產品目錄',
  'ID': '編號',
  'Date': '日期',
  'Data version': '資料版本',
  'Setup': '配搭',
  'Finish': '勝出方式',
  'Analysis': '分析',
} as const;

export type MessageKey = keyof typeof zhHK;
export const partLabels = {
  blade: 'blade', ratchet: 'ratchet', bit: 'bit',
  chip: 'Lock Chip', mainBlade: 'Main / Metal Blade', assistBlade: 'Assist Blade', overBlade: 'Over Blade',
} as const satisfies Record<import('./domain').PartType, MessageKey>;
export type Values = Record<string, string | number>;
export interface Message { key: MessageKey; values?: Values }
export type Translate = (key: MessageKey, values?: Values) => string;

export function translate(locale: Locale, key: MessageKey, values: Values = {}): string {
  const text = locale === 'zh-HK' ? zhHK[key] : key;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Missing translation value: ${name}`);
    return String(value);
  });
}

export function isMessageKey(value: string): value is MessageKey {
  return Object.hasOwn(zhHK, value);
}

export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const tag = language.toLowerCase().replaceAll('_', '-');
    if (tag === 'en' || tag.startsWith('en-')) return 'en';
    if (/^zh-(hant|hk|mo|tw)(-|$)/.test(tag)) return 'zh-HK';
  }
  return 'en';
}

export function isLocale(value: string): value is Locale {
  return value === 'en' || value === 'zh-HK';
}

export function formatBattleDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'zh-HK', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(date));
}

export class AppError extends Error {
  constructor(public readonly key: MessageKey, public readonly values: Values = {}) {
    super(translate('en', key, values));
    this.name = 'AppError';
  }
}

const fieldNames: Record<string, MessageKey> = {
  mine: 'My Beyblade', opponent: "Opponent's Beyblade",
  battles: 'Battle log', products: 'Catalogue', parts: 'Individual part', part: 'Part type',
  id: 'ID', date: 'Date', version: 'Data version', setup: 'Setup', name: 'Set name',
  source: 'Official source URL (optional)', owned: 'Owned', outcome: 'My result',
  finish: 'Finish',
  cx: 'CX blade units', ...partLabels,
};

export function formatError(error: unknown, locale: Locale): string {
  const t: Translate = (key, values) => translate(locale, key, values);
  if (error instanceof AppError) return t(error.key, error.values);
  if (error instanceof z.ZodError) {
    return error.issues.map(issue => {
      const fields = issue.path.map(part => {
        if (typeof part === 'number') return String(part + 1);
        return t(fieldNames[String(part)] ?? 'Analysis');
      }).join(' / ');
      const message = isMessageKey(issue.message) ? t(issue.message) : t('Invalid value. Check the required fields, format and limits.');
      return fields ? `${fields}: ${message}` : message;
    }).join('\n');
  }
  if (error instanceof SyntaxError) return t('Invalid JSON data. Select a valid backup file.');
  if (error instanceof Error) {
    return isMessageKey(error.message) ? t(error.message) : t('Operation failed: {detail}', { detail: error.message });
  }
  return t('Something went wrong. Please try again.');
}
