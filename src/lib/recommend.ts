/**
 * Team recommender.
 *
 * Given the trekker you want as your main (vanguard) slot, rank supports and
 * discs using four signals, each shown to the user as a reason:
 *   1. Element & role synergy    — same element, support/versatile class, and
 *                                  whether a support's buffs match what the
 *                                  main actually deals damage with.
 *   2. Community builds          — curated StellaDB builds for this main.
 *   3. Leaderboard meta          — how often top-100 players pair them.
 *   4. Disc notes / harmony fit  — main discs that boost the main's damage
 *                                  type; support discs that supply the notes
 *                                  those main discs' harmony skills need.
 * With "owned only", unowned picks are swapped for the closest owned option.
 */
import { coreTeam, type CommunityBuild, type Disc, type MetaUsage, type Trekker } from './types';

export type DmgCat = 'Auto Attack' | 'Skill' | 'Ultimate' | 'Mark' | 'Minion';
const CATS: DmgCat[] = ['Auto Attack', 'Skill', 'Ultimate', 'Mark', 'Minion'];

export interface Profile {
  element: string;
  cats: Record<DmgCat, number>; // normalized 0..1
  primary: DmgCat;
}

const strip = (e: string) => e.replace(/^(ADDBUFF:|ATTR_ASSIGNMENT:|HITTED_ADDITIONAL_:|ELEMENTTYPE_:)/, '');

function catOf(effect: string): DmgCat | null {
  const e = strip(effect);
  for (const c of CATS) if (e.includes(`${c} DMG`) || e.includes(`${c} Crit`) || e.startsWith(c)) return c;
  return null;
}

/** What does this trekker deal damage with when they're the main? */
export function profileOf(t: Trekker): Profile {
  const raw: Record<DmgCat, number> = { 'Auto Attack': 0, Skill: 0, Ultimate: 0, Mark: 0, Minion: 0 };
  for (const s of [t.normalAtk, t.skill, t.ultimate]) {
    for (const dt of s?.damageType || []) {
      const c = CATS.find((c) => dt.startsWith(c));
      if (c) raw[c] += 1;
    }
  }
  for (const p of [...(t.potential.mainCore || []), ...(t.potential.mainNormal || [])]) {
    for (const e of p.effectType || []) {
      const c = catOf(e);
      if (c) raw[c] += p.rarity === 'core' ? 2 : 1;
    }
  }
  const max = Math.max(1, ...Object.values(raw));
  const cats = Object.fromEntries(CATS.map((c) => [c, raw[c] / max])) as Record<DmgCat, number>;
  const primary = CATS.reduce((a, b) => (cats[b] > cats[a] ? b : a), 'Auto Attack' as DmgCat);
  return { element: t.element, cats, primary };
}

/** Score how well a list of effect types feeds a main's profile. */
function effectFit(effects: string[], prof: Profile): { score: number; hits: string[] } {
  let score = 0;
  const hits = new Set<string>();
  for (const raw of effects) {
    const e = strip(raw);
    const elMatch = e.includes(prof.element);
    const otherEl = ['Aqua', 'Ignis', 'Terra', 'Ventus', 'Lux', 'Umbra'].some((el) => el !== prof.element && e.includes(el));
    if (otherEl) continue;
    const c = catOf(e);
    if (c) {
      const w = prof.cats[c];
      if (w > 0.15) {
        score += w * (e.includes('Taken') ? 1.2 : 1);
        hits.add(`${c}${e.includes('Taken') ? ' vulnerability' : ''}`);
      }
    } else if (elMatch) {
      score += 0.9;
      hits.add(`${prof.element} ${e.includes('Taken') ? 'vulnerability' : 'DMG'}`);
    } else if (/^ATK|Crit|DEF PEN|Final DMG Taken/.test(e)) {
      score += 0.35;
      if (/Crit/.test(e)) hits.add('Crit');
      else if (/Final DMG Taken/.test(e)) hits.add('DMG taken');
      else if (/DEF PEN/.test(e)) hits.add('DEF PEN');
      else hits.add('ATK');
    }
  }
  return { score, hits: [...hits] };
}

export interface Reason {
  kind: 'synergy' | 'community' | 'meta' | 'notes';
  text: string;
}

export interface Ranked<T> {
  item: T;
  score: number;
  reasons: Reason[];
  owned: boolean;
}

export interface Context {
  trekkers: Trekker[];
  discs: Disc[];
  builds: CommunityBuild[];
  meta: MetaUsage;
  owned: { trekkers: Record<string, true>; discs: Record<string, true> };
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
/** Trust leaderboard rates less when only a handful of teams were seen. */
const confidence = (teams: number) => Math.min(1, teams / 30);

// ---------------------------------------------------------------- supports
export function rankSupports(main: Trekker, ctx: Context): Ranked<Trekker>[] {
  const prof = profileOf(main);
  const usage = ctx.meta.usage[main.id];
  const mainBuilds = ctx.builds.filter((b) => b.members[0] === main.id);
  const anyBuilds = ctx.builds.filter((b) => coreTeam(b).includes(main.id));

  return ctx.trekkers
    .filter((t) => t.id !== main.id)
    .map((t) => {
      const reasons: Reason[] = [];
      let score = 0;

      // 1. element & role synergy
      if (t.element === main.element) {
        score += 3;
        reasons.push({ kind: 'synergy', text: `Same element (${t.element})` });
      }
      const roleW = { Support: 1.5, Versatile: 1, Vanguard: 0.2 }[t.class] ?? 0;
      score += roleW;
      if (t.class !== 'Vanguard') reasons.push({ kind: 'synergy', text: `${t.class} role` });
      const supportEffects = [...(t.potential.supportCore || []), ...(t.potential.supportNormal || [])].flatMap((p) => p.effectType || []);
      const fit = effectFit(supportEffects, prof);
      const fitScore = Math.min(4, fit.score / 3);
      score += fitScore;
      if (fit.hits.length && fitScore > 0.6) reasons.push({ kind: 'synergy', text: `Buffs ${fit.hits.slice(0, 3).join(', ')}` });

      // 2. community builds
      const inMain = mainBuilds.filter((b) => coreTeam(b).includes(t.id)).length;
      const asAlt = mainBuilds.filter((b) => !coreTeam(b).includes(t.id) && b.members.includes(t.id)).length;
      const inAny = anyBuilds.filter((b) => coreTeam(b).includes(t.id)).length;
      if (inMain) {
        score += Math.min(4, 2 * inMain);
        reasons.push({ kind: 'community', text: `In ${inMain} community build${inMain > 1 ? 's' : ''} for ${main.name}` });
      } else if (asAlt) {
        score += Math.min(1.5, 0.75 * asAlt);
        reasons.push({ kind: 'community', text: `Listed as an alternate in ${main.name} builds` });
      } else if (inAny) {
        score += Math.min(1.5, 0.75 * inAny);
        reasons.push({ kind: 'community', text: `Appears with ${main.name} in community builds` });
      }

      // 3. leaderboard meta
      if (usage?.teams) {
        const rate = (usage.supports[t.id] || 0) / usage.teams;
        if (rate > 0) {
          score += rate * 7 * confidence(usage.teams);
          if (rate >= 0.05 && usage.teams >= 10) reasons.push({ kind: 'meta', text: `Used in ${pct(rate)} of top ${main.name} teams` });
        }
      }

      return { item: t, score, reasons, owned: !!ctx.owned.trekkers[t.id] };
    })
    .sort((a, b) => b.score - a.score);
}

/** How similar two trekkers are, for "closest owned swap". */
function trekkerSimilarity(a: Trekker, b: Trekker, prof: Profile): number {
  let s = 0;
  if (a.element === b.element) s += 2;
  if (a.class === b.class) s += 1;
  const fa = effectFit([...(a.potential.supportCore || []), ...(a.potential.supportNormal || [])].flatMap((p) => p.effectType || []), prof).hits;
  const fb = new Set(effectFit([...(b.potential.supportCore || []), ...(b.potential.supportNormal || [])].flatMap((p) => p.effectType || []), prof).hits);
  s += fa.filter((h) => fb.has(h)).length * 0.5;
  return s;
}

// ------------------------------------------------------------------- discs
export function noteDemand(mainDiscs: Disc[]): Record<string, number> {
  const need: Record<string, number> = {};
  for (const d of mainDiscs) {
    for (const s of [d.secondarySkill1, d.secondarySkill2]) {
      const req = s?.requirements?.[0];
      if (!req) continue;
      // Notes are shared, not spent: the team needs the highest requirement per note.
      for (const [note, n] of Object.entries(req)) need[note] = Math.max(need[note] || 0, n);
    }
  }
  return need;
}

export function notesOf(d: Disc, max = true): Record<string, number> {
  const list = d.supportNote || [];
  return (max ? list.at(-1) : list[0]) || {};
}

export function rankMainDiscs(main: Trekker, team: Trekker[], ctx: Context): Ranked<Disc>[] {
  const prof = profileOf(main);
  const usage = ctx.meta.usage[main.id];
  const names = new Set(team.map((t) => t.name));
  const mainBuilds = ctx.builds.filter((b) => b.members[0] === main.id);
  return ctx.discs
    .map((d) => {
      const reasons: Reason[] = [];
      let score = 0;
      if (d.element === main.element) {
        score += 2.5;
        reasons.push({ kind: 'synergy', text: `${d.element} disc` });
      } else if (d.element === 'None') score += 0.8;
      else score -= 1;
      const sig = d.char.filter((c) => names.has(c));
      if (sig.length) {
        score += 2.5;
        reasons.push({ kind: 'synergy', text: `Signature for ${sig.join(', ')}` });
      }
      const effects = [d.mainSkill, d.secondarySkill1, d.secondarySkill2].flatMap((s) => s?.effectType || []);
      const fit = effectFit(effects, prof);
      score += Math.min(3, fit.score / 1.5);
      if (fit.hits.length) reasons.push({ kind: 'notes', text: `Boosts ${fit.hits.slice(0, 3).join(', ')}` });
      score += (d.star - 3) * 0.4;
      const inBuilds = mainBuilds.filter((b) => b.discs.slice(0, 7).includes(d.id)).length;
      if (inBuilds) {
        score += Math.min(3, 1.5 * inBuilds);
        reasons.push({ kind: 'community', text: `In ${inBuilds} community build${inBuilds > 1 ? 's' : ''}` });
      }
      if (usage?.teams) {
        const rate = (usage.mainDiscs[d.id] || 0) / usage.teams;
        if (rate > 0) {
          score += rate * 6 * confidence(usage.teams);
          if (rate >= 0.05 && usage.teams >= 10) reasons.push({ kind: 'meta', text: `Main disc in ${pct(rate)} of top teams` });
        }
      }
      return { item: d, score, reasons, owned: !!ctx.owned.discs[d.id] };
    })
    .sort((a, b) => b.score - a.score);
}

export function rankSupportDiscs(main: Trekker, mainDiscs: Disc[], ctx: Context): Ranked<Disc>[] {
  const need = noteDemand(mainDiscs);
  const total = Object.values(need).reduce((a, b) => a + b, 0) || 1;
  const usage = ctx.meta.usage[main.id];
  const chosen = new Set(mainDiscs.map((d) => d.id));
  return ctx.discs
    .filter((d) => !chosen.has(d.id))
    .map((d) => {
      const reasons: Reason[] = [];
      const notes = notesOf(d);
      let covered = 0;
      const useful: string[] = [];
      for (const [n, v] of Object.entries(notes)) {
        if (need[n]) {
          covered += Math.min(v, need[n]);
          useful.push(`${n.replace('Melody of ', '')} ×${v}`);
        }
      }
      let score = (covered / total) * 8;
      if (useful.length) reasons.push({ kind: 'notes', text: `Supplies ${useful.join(', ')}` });
      if (d.element === main.element) score += 1;
      score += (d.star - 3) * 0.3;
      if (usage?.teams) {
        const rate = (usage.subDiscs[d.id] || 0) / usage.teams;
        if (rate > 0) {
          score += rate * 5 * confidence(usage.teams);
          if (rate >= 0.05 && usage.teams >= 10) reasons.push({ kind: 'meta', text: `Support disc in ${pct(rate)} of top teams` });
        }
      }
      return { item: d, score, reasons, owned: !!ctx.owned.discs[d.id] };
    })
    .sort((a, b) => b.score - a.score);
}

function discSimilarity(a: Disc, b: Disc): number {
  let s = 0;
  if (a.element === b.element) s += 2;
  const ea = new Set([a.mainSkill, a.secondarySkill1, a.secondarySkill2].flatMap((x) => x?.effectType || []).map(strip));
  const eb = [b.mainSkill, b.secondarySkill1, b.secondarySkill2].flatMap((x) => x?.effectType || []).map(strip);
  s += eb.filter((e) => ea.has(e)).length * 0.5;
  const na = notesOf(a);
  for (const n of Object.keys(notesOf(b))) if (na[n]) s += 0.5;
  return s;
}

// ------------------------------------------------------------- full team
export interface Swap<T> {
  ideal: Ranked<T>;
  pick: Ranked<T> | null; // owned replacement (or the ideal itself if owned)
}

export interface TeamSuggestion {
  main: Trekker;
  profile: Profile;
  supports: Swap<Trekker>[];
  mainDiscs: Swap<Disc>[];
  supportDiscs: Swap<Disc>[];
  supportRanking: Ranked<Trekker>[];
  mainDiscRanking: Ranked<Disc>[];
  supportDiscRanking: Ranked<Disc>[];
  metaTeams: number;
}

function pickWithSwaps<T extends { id: number }>(
  ranked: Ranked<T>[],
  n: number,
  ownedOnly: boolean,
  sim: (a: T, b: T) => number,
  exclude = new Set<number>(),
): Swap<T>[] {
  const ideal = ranked.filter((r) => !exclude.has(r.item.id)).slice(0, n);
  if (!ownedOnly) return ideal.map((r) => ({ ideal: r, pick: r }));
  const used = new Set<number>(exclude);
  ideal.forEach((r) => r.owned && used.add(r.item.id));
  return ideal.map((r) => {
    if (r.owned) return { ideal: r, pick: r };
    // closest owned option, weighted by its own score
    let best: Ranked<T> | null = null;
    let bestVal = -Infinity;
    for (const c of ranked) {
      if (!c.owned || used.has(c.item.id)) continue;
      const v = sim(r.item, c.item) + c.score * 0.6;
      if (v > bestVal) {
        bestVal = v;
        best = c;
      }
    }
    if (best) used.add(best.item.id);
    return { ideal: r, pick: best };
  });
}

export function suggestTeam(main: Trekker, ctx: Context, ownedOnly: boolean): TeamSuggestion {
  const profile = profileOf(main);
  const supportRanking = rankSupports(main, ctx);
  const supports = pickWithSwaps(supportRanking, 2, ownedOnly, (a, b) => trekkerSimilarity(a, b, profile));
  const team = [main, ...supports.map((s) => s.pick?.item).filter(Boolean)] as Trekker[];
  const mainDiscRanking = rankMainDiscs(main, team, ctx);
  const mainDiscs = pickWithSwaps(mainDiscRanking, 3, ownedOnly, discSimilarity);
  const chosenMain = mainDiscs.map((s) => s.pick?.item).filter(Boolean) as Disc[];
  const supportDiscRanking = rankSupportDiscs(main, chosenMain, ctx);
  const supportDiscs = pickWithSwaps(
    supportDiscRanking,
    3,
    ownedOnly,
    discSimilarity,
    new Set(chosenMain.map((d) => d.id)),
  );
  return {
    main,
    profile,
    supports,
    mainDiscs,
    supportDiscs,
    supportRanking,
    mainDiscRanking,
    supportDiscRanking,
    metaTeams: ctx.meta.usage[main.id]?.teams || 0,
  };
}

/** Harmony skill tiers reached for each main disc, given total notes. */
export function harmonyStatus(mainDiscs: Disc[], notes: Record<string, number>) {
  return mainDiscs.flatMap((d) =>
    [d.secondarySkill1, d.secondarySkill2].filter(Boolean).map((s) => {
      const reqs = s!.requirements || [];
      let tier = 0;
      reqs.forEach((r, i) => {
        if (Object.entries(r).every(([n, v]) => (notes[n] || 0) >= v)) tier = i + 1;
      });
      const next = reqs[tier];
      return { disc: d, skill: s!, tier, maxTier: reqs.length, next };
    }),
  );
}
