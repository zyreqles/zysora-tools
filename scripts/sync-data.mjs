#!/usr/bin/env node
/**
 * Stella Compass data sync.
 *
 * Pulls community-maintained Stella Sora data from public GitHub repos and
 * writes slim JSON files to public/data/. Run by the GitHub Action on a
 * schedule, or locally with `npm run sync`.
 *
 * Sources (see README "Credits"):
 *  - AutumnVN/ss-data        processed game data (GPL-3.0)
 *  - AutumnVN/ssleaderboard  Boss Blitz / Finale Echoing rankings (GPL-3.0)
 *  - AutumnVN/stelladb       community team builds (AGPL-3.0)
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'data');
const RAW = 'https://raw.githubusercontent.com';
const SS_DATA = `${RAW}/AutumnVN/ss-data/refs/heads/main`;
const SS_LB = `${RAW}/AutumnVN/ssleaderboard/refs/heads/main`;
const STELLADB_REPO = 'AutumnVN/stelladb';
const STELLADB_RAW = `${RAW}/${STELLADB_REPO}/refs/heads/main`;

// Optional: point at local clones instead of the network (useful offline).
const LOCAL = {
  ssData: process.env.SS_DATA_DIR,
  lb: process.env.SS_LB_DIR,
  stelladb: process.env.STELLADB_DIR,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, attempts = 5) {
  let err;
  let useToken = true;
  for (let i = 0; i < attempts; i++) {
    try {
      const headers = { 'User-Agent': 'stella-compass-sync' };
      // Optional: set GITHUB_TOKEN to raise the API rate limit for the builds listing.
      if (useToken && url.startsWith('https://api.github.com') && process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }
      const res = await fetch(url, { headers });
      if (res.ok) return await res.text();
      err = new Error(`HTTP ${res.status} for ${url}`);
      if (res.status === 404) break;
      if (res.status === 401) useToken = false; // bad token: retry anonymously
    } catch (e) {
      err = e;
    }
    await sleep(500 * (i + 1));
  }
  throw err;
}

async function load(source, file) {
  const dir = LOCAL[source];
  if (dir && existsSync(path.join(dir, file))) {
    return JSON.parse(await readFile(path.join(dir, file), 'utf8'));
  }
  const base = source === 'ssData' ? SS_DATA : source === 'lb' ? SS_LB : STELLADB_RAW;
  return JSON.parse(await fetchText(`${base}/${file}`));
}

async function tryLoad(source, file, fallback = null) {
  try {
    return await load(source, file);
  } catch (e) {
    console.warn(`  ! could not load ${source}/${file}: ${e.message}`);
    return fallback;
  }
}

/** Drop localized (CN/JP/KR/TW) fields and noisy tooltip data. */
const DROP_KEYS = new Set(['paramsTooltips', 'hiddenParamsTooltips', 'damageTag', 'hitSources', 'addAttrType']);
function slim(o) {
  if (Array.isArray(o)) return o.map(slim);
  if (o && typeof o === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (/(CN|JP|KR|TW)$/.test(k) || DROP_KEYS.has(k)) continue;
      out[k] = slim(v);
    }
    return out;
  }
  return o;
}

async function write(name, data) {
  await writeFile(path.join(OUT, name), JSON.stringify(data));
  const kb = (JSON.stringify(data).length / 1024).toFixed(0);
  console.log(`  ✓ ${name} (${kb} KB)`);
}

// ---------------------------------------------------------------- trekkers
function buildTrekkers(chars, unreleased) {
  const list = [];
  for (const c of Object.values(chars)) {
    if (!c || !c.name || unreleased?.[c.id]) continue;
    const s = slim(c);
    // Keep stat rows at milestone levels only.
    const stat = (s.stat || []).filter((r) => r.Level === 1 || r.Level % 10 === 0 || r.Level === s.stat.at(-1).Level);
    list.push({
      id: s.id,
      name: s.name,
      star: s.star,
      element: s.element,
      class: s.class,
      attackType: s.attackType,
      style: s.style,
      force: s.force,
      tag: s.tag,
      cv: { cn: s.cnCv, jp: s.jpCv },
      source: s.source,
      birthday: s.birthday,
      loveGift: s.loveGift,
      hateGift: s.hateGift,
      date: s.date,
      fixedStat: s.fixedStat,
      normalAtk: s.normalAtk,
      skill: s.skill,
      supportSkill: s.supportSkill,
      ultimate: s.ultimate,
      potential: s.potential,
      talent: s.talent,
      stat,
      upgrade: s.upgrade,
      skillUpgrade: s.skillUpgrade,
    });
  }
  return list.sort((a, b) => b.id - a.id);
}

// ------------------------------------------------------------------- discs
function buildDiscs(discs) {
  return Object.values(discs)
    .filter((d) => d && d.name)
    .map((d) => {
      const s = slim(d);
      const stat = s.stat || [];
      return {
        id: s.id,
        name: s.name,
        star: s.star,
        element: s.element,
        tag: s.tag,
        char: s.char,
        source: s.source,
        mainSkill: s.mainSkill,
        secondarySkill1: s.secondarySkill1,
        secondarySkill2: s.secondarySkill2,
        supportNote: s.supportNote,
        statMax: stat.at(-1),
        statMin: stat[0],
        dupe: s.dupe,
      };
    })
    .sort((a, b) => b.star - a.star || b.id - a.id);
}

// ----------------------------------------------------------------- enemies
function collectEnemies(sources) {
  const map = new Map();
  const add = (m, where) => {
    if (!m || !m.name || !m.icon) return;
    const key = `${m.name}|${m.icon}`;
    let e = map.get(key);
    if (!e) {
      e = { name: m.name, icon: m.icon, type: m.type, weakTo: [], resistTo: [], foundIn: [], stat: null };
      map.set(key, e);
    }
    for (const w of [].concat(m.weakTo || [])) if (w && w !== 'None' && !e.weakTo.includes(w)) e.weakTo.push(w);
    for (const r of [].concat(m.resistTo || [])) if (r && r !== 'None' && !e.resistTo.includes(r)) e.resistTo.push(r);
    if (!e.foundIn.includes(where)) e.foundIn.push(where);
    if (!e.stat && m.stat && !Array.isArray(m.stat)) {
      const { HP, ATK, DEF, Resilience } = m.stat;
      e.stat = { HP, ATK, DEF, Resilience };
    }
  };
  const walk = (o, where) => {
    if (Array.isArray(o)) return o.forEach((x) => walk(x, where));
    if (o && typeof o === 'object') {
      if (Array.isArray(o.monster)) o.monster.forEach((m) => add(m, where));
      for (const [k, v] of Object.entries(o)) if (k !== 'monster' && typeof v === 'object') walk(v, where);
    }
  };
  for (const [where, data] of Object.entries(sources)) if (data) walk(data, where);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// ------------------------------------------------------------------ events
async function buildEvents() {
  const groups = await tryLoad('ssData', 'EN/bin/ActivityGroup.json', {});
  const lang = await tryLoad('ssData', 'EN/language/en_US/ActivityGroup.json', {});
  const events = [];
  for (const g of Object.values(groups || {})) {
    const notes = Object.entries(lang || {})
      .filter(([k]) => k.startsWith(`ActivityGroup.${g.Id}.`))
      .map(([, v]) => v)
      .join('\n');
    const m =
      notes.match(/\[([^\]]+)\] event has begun/i) ||
      notes.match(/The event:\s*(.+?) has begun/i) ||
      notes.match(/The (.+?) event has begun/i);
    const kindName = { 1: 'Story Event', 2: 'Story Event', 3: 'Co-op Event' }[g.ActivityGroupType] || 'Event';
    const banner = g.EnterRes ? g.EnterRes.split('/').pop() : null;
    events.push({
      id: g.Id,
      name: m ? m[1].replace(/^\[|\]$/g, '').trim() : `${kindName} (${(g.StartTime || '').slice(0, 10)})`,
      start: g.StartTime,
      end: g.EnterEndTime || g.EndTime,
      battleEnd: g.EndTime,
      banner,
      notes: notes.replace(/^\[Event Notes\]\s*/i, '').trim(),
      rewards: (g.RewardsShow || []).slice(0, 12),
    });
  }
  return events.sort((a, b) => (a.start < b.start ? 1 : -1));
}

// ---------------------------------------------------------------- rankings
function slimRankEntry(r) {
  return {
    rank: r.Rank,
    name: r.NickName,
    score: r.Score,
    teams: (r.Teams || []).map((t) => ({
      chars: (t.Chars || []).map((c) => c.Id),
      discs: t.Discs || [],
      score: t.LevelScore,
      level: t.LevelId,
    })),
  };
}

function summarizeUsage(list, n = 25) {
  return (list || []).slice(0, n).map(({ users, ...rest }) => ({ ...rest, users: users?.length ?? rest.count }));
}

async function buildRankings() {
  const season = await tryLoad('lb', 'season.json');
  const meta = await tryLoad('lb', 'meta.json', {});
  if (!season) return null;
  const out = { updated: new Date().toISOString(), seasons: [] };
  for (const key of [season.BB_SEASON, season.FE_SEASON].filter(Boolean)) {
    const data = await tryLoad('lb', `${key}.json`);
    if (!data?.region) continue;
    const regions = {};
    for (const [region, r] of Object.entries(data.region)) {
      regions[region] = {
        refreshed: r.LastRefreshTime ? Number(r.LastRefreshTime) * 1000 : null,
        total: r.Total,
        rank: (r.Rank || []).map(slimRankEntry),
        usage: Object.fromEntries(Object.entries(r.UsageByFloor || {}).map(([f, l]) => [f, summarizeUsage(l)])),
        teams: Object.fromEntries(Object.entries(r.UsageTeamByFloor || {}).map(([f, l]) => [f, summarizeUsage(l, 15)])),
      };
    }
    out.seasons.push({
      key,
      kind: key.startsWith('bb') ? 'blitz' : 'raid',
      name: key.startsWith('bb') ? `Boss Blitz S${key.replace(/\D/g, '')}` : `Finale Echoing S${key.replace(/\D/g, '')}`,
      floors: meta?.[key]?.floor || {},
      regions,
    });
  }
  return out;
}

/**
 * Aggregate the top-100 teams from every available leaderboard season into
 * "who pairs with whom" counts. Powers the team recommender's meta signal.
 */
async function buildMetaUsage() {
  const keys = [];
  for (let i = 1; i <= 40; i++) keys.push(`bb${i}`);
  for (let i = 1; i <= 20; i++) keys.push(`fe${i}`);
  const usage = {}; // mainId -> { teams, supports:{id:n}, discs:{id:n}, mainDiscs:{id:n} }
  let seasons = 0;
  for (const key of keys) {
    let data;
    try {
      data = await load('lb', `${key}.json`);
    } catch {
      continue;
    }
    seasons++;
    const all = data?.region?.all || Object.values(data?.region || {})[0];
    for (const r of all?.Rank || []) {
      for (const t of r.Teams || []) {
        const chars = (t.Chars || []).map((c) => c.Id);
        if (!chars.length) continue;
        const main = chars[0];
        const u = (usage[main] ||= { teams: 0, supports: {}, discs: {}, mainDiscs: {}, subDiscs: {} });
        u.teams++;
        for (const s of chars.slice(1)) u.supports[s] = (u.supports[s] || 0) + 1;
        (t.Discs || []).forEach((d, i) => {
          u.discs[d] = (u.discs[d] || 0) + 1;
          const bucket = i < 3 ? u.mainDiscs : u.subDiscs;
          bucket[d] = (bucket[d] || 0) + 1;
        });
      }
    }
    console.log(`    · usage from ${key}`);
  }
  return { seasons, usage };
}

// ------------------------------------------------------------------ builds
function parseFrontmatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n?/);
  const fm = {};
  if (m) for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return { fm, body: m ? md.slice(m[0].length) : md };
}

async function buildCommunityBuilds(trekkers, discs) {
  let files = [];
  if (LOCAL.stelladb) {
    const { readdir } = await import('node:fs/promises');
    const base = path.join(LOCAL.stelladb, 'src/content/team');
    for (const el of await readdir(base)) {
      for (const f of await readdir(path.join(base, el))) {
        files.push({ path: `src/content/team/${el}/${f}`, text: await readFile(path.join(base, el, f), 'utf8') });
      }
    }
  } else {
    const tree = JSON.parse(await fetchText(`https://api.github.com/repos/${STELLADB_REPO}/git/trees/main?recursive=1`));
    const paths = tree.tree.map((t) => t.path).filter((p) => /^src\/content\/team\/[^/]+\/[^/]+\.md$/.test(p));
    for (const p of paths) files.push({ path: p, text: await fetchText(`${STELLADB_RAW}/${p}`) });
  }

  const byName = new Map(trekkers.map((t) => [t.name.toLowerCase(), t.id]));
  const discByName = new Map(discs.map((d) => [d.name.toLowerCase(), d.id]));
  return files
    .map(({ path: p, text }) => {
      const [, element, file] = p.match(/team\/([^/]+)\/([^/]+)\.md$/);
      const { fm, body } = parseFrontmatter(text);
      const members = [...body.matchAll(/^# (.+)$/gm)]
        .map((m) => byName.get(m[1].trim().toLowerCase()))
        .filter(Boolean);
      const discSection = body.split(/^## Disc\s*$/m)[1]?.split(/^#{1,2} /m)[0] || '';
      const discIds = [...discSection.matchAll(/disc\[([^\],]+)/g)]
        .map((m) => discByName.get(m[1].trim().toLowerCase()))
        .filter(Boolean);
      return {
        id: `${element}-${file}`,
        element: element[0].toUpperCase() + element.slice(1),
        title: fm.title || file,
        wip: fm.wip === 'true',
        members,
        discs: [...new Set(discIds)],
        body,
        source: `https://github.com/${STELLADB_REPO}/blob/main/${p}`,
      };
    })
    .sort((a, b) => a.element.localeCompare(b.element) || a.title.localeCompare(b.title));
}

// -------------------------------------------------------------- calculators
async function buildProgression() {
  const [charUp, charExp, discExp, advance, affLevel, affGift, affTemplate, config, discPromote] = await Promise.all([
    tryLoad('ssData', 'EN/bin/CharacterUpgrade.json', {}),
    tryLoad('ssData', 'EN/bin/CharItemExp.json', {}),
    tryLoad('ssData', 'EN/bin/DiscItemExp.json', {}),
    tryLoad('ssData', 'EN/bin/CharacterAdvance.json', {}),
    tryLoad('ssData', 'EN/bin/AffinityLevel.json', {}),
    tryLoad('ssData', 'EN/bin/AffinityGift.json', {}),
    tryLoad('ssData', 'EN/bin/CharAffinityTemplate.json', {}),
    tryLoad('ssData', 'EN/bin/Config.json', {}),
    tryLoad('ssData', 'EN/bin/DiscPromote.json', {}),
  ]);
  const levelExp = {}; // rarity -> [exp to go from level i to i+1]
  for (const r of Object.values(charUp)) {
    if (!r.Rarity || !r.Level) continue;
    (levelExp[r.Rarity] ||= [])[r.Level] = r.Exp || 0;
  }
  const affinity = { templates: {}, charTemplate: {}, gifts: [], preference: [50, 0, -20] };
  for (const l of Object.values(affLevel)) {
    if (!l.AffinityLevel) continue;
    (affinity.templates[l.TemplateId] ||= [])[l.AffinityLevel] = l.NeedExp || 0;
  }
  for (const t of Object.values(affTemplate)) affinity.charTemplate[t.Id] = t.TemplateId;
  for (const g of Object.values(affGift)) affinity.gifts.push({ id: g.Id, base: g.BaseAffinity, tag: g.Tags?.[0] });
  const pref = config?.AffinityGiftPreferenceProp?.Value;
  if (pref) affinity.preference = pref.split(',').map(Number);
  const advances = {};
  for (const a of Object.values(advance)) {
    const mats = {};
    for (let i = 1; i <= 4; i++) if (a[`Tid${i}`]) mats[a[`Tid${i}`]] = a[`Qty${i}`];
    (advances[a.Group] ||= [])[a.AdvanceLvl] = { mats, gold: a.GoldQty || 0 };
  }
  const discPromo = {};
  for (const p of Object.values(discPromote)) {
    const mats = {};
    for (let i = 1; i <= 4; i++) if (p[`ItemId${i}`]) mats[p[`ItemId${i}`]] = p[`Num${i}`] || 1;
    discPromo[p.Id] = { mats, gold: p.ExpenseGold || 0 };
  }
  return {
    levelExp,
    charExpItems: Object.values(charExp).map((e) => ({ id: e.ItemId, exp: e.ExpValue })),
    discExpItems: Object.values(discExp).map((e) => ({ id: e.ItemId, exp: e.Exp })),
    advances,
    discPromo,
    affinity,
    dailyResetUtcHour: 20, // 13:00 UTC-7 (global server)
  };
}

function buildItems(items, keepIds) {
  const out = {};
  for (const [id, it] of Object.entries(items)) {
    if (keepIds.has(Number(id)) || keepIds.has(it.name) || /^Melody of /.test(it.name)) {
      out[id] = { name: it.name, rarity: it.rarity, type: it.type };
    }
  }
  return out;
}

// -------------------------------------------------------------------- main
async function main() {
  await mkdir(OUT, { recursive: true });
  console.log('Syncing Stella Sora data…');

  const [chars, unreleased, discsRaw, emblem, gacha, raid, blitz, ground, ascension, arena, cata, duel, siege, items, word] =
    await Promise.all([
      load('ssData', 'character.json'),
      tryLoad('ssData', 'unreleased.json', {}),
      load('ssData', 'disc.json'),
      tryLoad('ssData', 'emblem.json', {}),
      tryLoad('ssData', 'gacha.json', {}),
      tryLoad('ssData', 'raid.json', {}),
      tryLoad('ssData', 'blitz.json', {}),
      tryLoad('ssData', 'ground.json', {}),
      tryLoad('ssData', 'ascension.json', {}),
      tryLoad('ssData', 'arena.json', {}),
      tryLoad('ssData', 'cata.json', {}),
      tryLoad('ssData', 'duel.json', {}),
      tryLoad('ssData', 'siege.json', {}),
      tryLoad('ssData', 'item.json', {}),
      tryLoad('ssData', 'word.json', {}),
    ]);

  const trekkers = buildTrekkers(chars, unreleased);
  const discs = buildDiscs(discsRaw);
  await write('trekkers.json', trekkers);
  await write('discs.json', discs);
  await write('emblems.json', slim(emblem));
  await write('banners.json', Object.values(gacha).sort((a, b) => (a.startTime < b.startTime ? 1 : -1)));
  await write('raids.json', slim(Object.values(raid)));
  await write(
    'blitz.json',
    slim(Object.values(blitz)).map((b) => ({
      ...b,
      stat: Array.isArray(b.stat) ? b.stat.filter((r) => r.Level === 1 || r.Level % 10 === 0) : b.stat,
    })),
  );
  await write('worldboss.json', slim(Object.entries(ground).map(([id, g]) => ({ id: Number(id), ...g }))));
  await write('monolith.json', slim(Object.entries(ascension).map(([id, a]) => ({ id: Number(id), ...a }))));
  await write('keywords.json', Object.fromEntries(Object.values(word).map((w) => [w.name, w.desc])));
  await write(
    'enemies.json',
    collectEnemies({ Monolith: ascension, Raid: raid, 'Boss Blitz': blitz, 'World Boss': ground, 'Infinite Arena': arena, Catastrophe: cata, Duel: duel, 'Trace Hunt': siege }),
  );

  // Items referenced by upgrades, gifts and notes.
  const keep = new Set();
  for (const t of trekkers) {
    for (const row of [...(t.upgrade || []), ...(t.skillUpgrade || [])]) Object.keys(row).forEach((k) => keep.add(k));
    [...(t.loveGift || []), ...(t.hateGift || [])].forEach((g) => keep.add(g));
  }
  const progression = await buildProgression();
  progression.affinity.gifts.forEach((g) => keep.add(g.id));
  progression.charExpItems.forEach((g) => keep.add(g.id));
  progression.discExpItems.forEach((g) => keep.add(g.id));
  Object.values(progression.advances).flat().forEach((a) => a && Object.keys(a.mats).forEach((k) => keep.add(Number(k))));
  Object.values(progression.discPromo).forEach((a) => Object.keys(a.mats).forEach((k) => keep.add(Number(k))));
  await write('items.json', buildItems(items, keep));
  await write('progression.json', progression);
  await write('events.json', await buildEvents());

  const rankings = await buildRankings();
  if (rankings) await write('rankings.json', rankings);
  await write('meta-usage.json', await buildMetaUsage());

  try {
    await write('builds.json', await buildCommunityBuilds(trekkers, discs));
  } catch (e) {
    console.warn(`  ! community builds skipped: ${e.message}`);
  }

  await write('manifest.json', { updated: new Date().toISOString(), trekkers: trekkers.length, discs: discs.length });
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
