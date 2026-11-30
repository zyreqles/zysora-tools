export type Element = 'Aqua' | 'Ignis' | 'Terra' | 'Ventus' | 'Lux' | 'Umbra' | 'None';
export type TrekkerClass = 'Vanguard' | 'Versatile' | 'Support';

export type Params = (string | number)[] | string | undefined;

export interface Skill {
  id: number;
  name: string;
  desc: string;
  cooldown?: string;
  energy?: number;
  icon?: string;
  params?: Params;
  damageType?: string[];
  effectType?: string[];
}

export interface Potential extends Skill {
  rarity?: string;
  corner?: string;
}

export interface Trekker {
  id: number;
  name: string;
  star: number;
  element: Element;
  class: TrekkerClass;
  attackType: string;
  style: string;
  force: string;
  tag: string[];
  cv: { cn?: string; jp?: string };
  source: string[];
  birthday: string;
  loveGift: string[];
  hateGift: string[];
  date: { id: number; name: string; clue: string }[];
  fixedStat: Record<string, string | number>;
  normalAtk: Skill;
  skill: Skill;
  supportSkill: Skill;
  ultimate: Skill;
  potential: {
    mainCore?: Potential[];
    mainNormal?: Potential[];
    common?: Potential[];
    supportCore?: Potential[];
    supportNormal?: Potential[];
  };
  talent: { name: string; boost: Skill[] }[];
  stat: Record<string, string | number>[];
  upgrade: Record<string, number>[];
  skillUpgrade: Record<string, number>[];
}

export interface DiscSkill extends Skill {
  requirements?: Record<string, number>[];
}

export interface Disc {
  id: number;
  name: string;
  star: number;
  element: Element;
  tag: string[];
  char: string[];
  source: string[];
  mainSkill: DiscSkill;
  secondarySkill1?: DiscSkill;
  secondarySkill2?: DiscSkill;
  supportNote: Record<string, number>[];
  statMax?: Record<string, number>;
  statMin?: Record<string, number>;
  dupe?: Record<string, number>[];
}

export interface Banner {
  id: number;
  type: string;
  name: string;
  icon: string;
  rateUp5Star: { id: number; name: string; element: Element }[];
  rateUp4Star: { id: number; name: string; element: Element }[];
  startTime: string;
  endTime: string;
}

export interface GameEvent {
  id: number;
  name: string;
  start: string;
  end: string;
  battleEnd?: string;
  banner: string | null;
  notes: string;
}

export interface Monster {
  name: string;
  icon: string;
  type?: string;
  weakTo?: string[] | string;
  resistTo?: string[] | string;
  stat?: Record<string, string | number>;
}

export interface Enemy {
  name: string;
  icon: string;
  type?: string;
  weakTo: string[];
  resistTo: string[];
  foundIn: string[];
  stat: Record<string, number> | null;
}

export interface Mechanic {
  name: string;
  desc: string;
  icon?: string;
  params?: Params;
}

export interface CommunityBuild {
  id: string;
  element: string;
  title: string;
  wip: boolean;
  /** Every trekker the guide covers, in order. First = main, next two = supports, the rest = alternates. */
  members: number[];
  discs: number[];
  body: string;
  source: string;
}

export interface RankTeam {
  chars: number[];
  discs: number[];
  score: number;
  level: number;
}
export interface RankEntry {
  rank: number;
  name: string;
  score: number;
  teams: RankTeam[];
}
export interface UsageRow {
  id?: number;
  key?: string;
  main?: number;
  members?: number[];
  name: string;
  count: number;
  users: number;
}
export interface RankRegion {
  refreshed: number | null;
  total: number;
  rank: RankEntry[];
  usage: Record<string, UsageRow[]>;
  teams: Record<string, UsageRow[]>;
}
export interface RankSeason {
  key: string;
  kind: 'blitz' | 'raid';
  name: string;
  floors: Record<string, { name: string; icon: string }>;
  regions: Record<string, RankRegion>;
}
export interface Rankings {
  updated: string;
  seasons: RankSeason[];
}

export interface MetaUsage {
  seasons: number;
  usage: Record<
    string,
    {
      teams: number;
      supports: Record<string, number>;
      discs: Record<string, number>;
      mainDiscs: Record<string, number>;
      subDiscs: Record<string, number>;
    }
  >;
}

export interface Progression {
  levelExp: Record<string, number[]>;
  charExpItems: { id: number; exp: number }[];
  discExpItems: { id: number; exp: number }[];
  advances: Record<string, ({ mats: Record<string, number>; gold: number } | null)[]>;
  affinity: {
    templates: Record<string, number[]>;
    charTemplate: Record<string, number>;
    gifts: { id: number; base: number; tag: number }[];
    preference: number[];
  };
  dailyResetUtcHour: number;
}

export type Items = Record<string, { name: string; rarity?: string; type?: string }>;

/** A Stella Sora team is 3 trekkers: the first three guide sections. */
export const coreTeam = (b: CommunityBuild) => b.members.slice(0, 3);
/** Substitutes the guide suggests if you're missing a core member. */
export const alternates = (b: CommunityBuild) => b.members.slice(3);
