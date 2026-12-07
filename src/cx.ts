import { normalize, type CxBlade } from './domain';

// Stock breakdowns: BeyXBuild product records and Beyblade X Wiki's Custom Line parts list.
const stock = new Map<string, CxBlade>();
function preset(blade: string, chip: string, mainBlade: string, assistBlade: string, overBlade?: string) {
  stock.set(normalize(blade), { chip, mainBlade, assistBlade, ...(overBlade ? { overBlade } : {}) });
}
preset('Dran Brave S', 'Dran', 'Brave', 'Slash');
preset('Wizard Arc R', 'Wizard', 'Arc', 'Round');
preset('Perseus Dark B', 'Perseus', 'Dark', 'Bumper');
preset('Hells Reaper T', 'Hells', 'Reaper', 'Turn');
preset('Rhino Reaper C', 'Rhino', 'Reaper', 'Charge');
preset('Hells Arc T', 'Hells', 'Arc', 'Turn');
preset('Fox Brush J', 'Fox', 'Brush', 'Jaggy');
preset('Pegasus Blast A', 'Pegasus', 'Blast', 'Assault');
preset('Cerberus Flame W', 'Cerberus', 'Flame', 'Wheel');
preset('Whale Flame M', 'Whale', 'Flame', 'Massive');
preset('Cerberus Dark W', 'Cerberus', 'Dark', 'Wheel');
preset('Sol Eclipse D', 'Sol', 'Eclipse', 'Dual');
preset('Wolf Hunt F', 'Wolf', 'Hunt', 'Free');
preset('Emperor Might H', 'Emperor', 'Might', 'Heavy');
preset('Phoenix Flare Z', 'Phoenix', 'Flare', 'Zillion');
preset('Bahamut Blitz BK', 'Bahamut', 'Blitz', 'Knuckle', 'Break');
preset('Knight Fortress GV', 'Knight', 'Fortress', 'Vertical', 'Guard');
preset('Ragna Rage FE', 'Ragna', 'Rage', 'Erase', 'Flow');
preset('Unicorn Delta PO', 'Unicorn', 'Delta', 'Odd', 'Peak');
preset('Brachio Whip OW', 'Brachio', 'Whip', 'Wheel', 'Outer');
preset('Croco Tread TQ', 'Croco', 'Tread', 'Quell', 'Tough');
preset('Phoenix Force WH', 'Phoenix 2', 'Force', 'Heavy', 'Weight');
preset('Wolf Flame D', 'Wolf', 'Flame', 'Dual');
preset('Cerberus Reaper B', 'Cerberus', 'Reaper', 'Bumper');
preset('Hells Brave J', 'Hells', 'Brave', 'Jaggy');
preset('Pegasus Brush M', 'Pegasus', 'Brush', 'Massive');
preset('Sol Brave C', 'Sol', 'Brave', 'Charge');

export function stockCx(blade: string): CxBlade | undefined {
  const units = stock.get(normalize(blade));
  return units && { ...units };
}

export function cxUnitInFormat(part: keyof CxBlade, name: string, expand: boolean): boolean {
  return [...stock.values()].some(cx => Boolean(cx.overBlade) === expand && normalize(cx[part] ?? '') === normalize(name));
}
