import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LZString from 'lz-string';
import { toPng } from 'html-to-image';
import { indexBy, useData } from '../lib/data';
import { img } from '../lib/assets';
import { useCollection } from '../lib/collection';
import { harmonyStatus, noteDemand, notesOf, suggestTeam, type Ranked, type Reason, type Swap } from '../lib/recommend';
import { DiscPicker, TrekkerPicker } from '../components/Picker';
import { ElementBadge, Img, Loading, PageHead, Stars, Thumb, toast } from '../components/ui';
import { I } from '../components/icons';
import { NoteChip } from './DiscDetail';
import { SITE } from '../config';
import type { Disc, Trekker } from '../lib/types';

interface Preset {
  name: string;
  main: number | null;
  supports: (number | null)[];
  mainDiscs: (number | null)[];
  subDiscs: (number | null)[];
}
const blank = (): Preset => ({ name: '', main: null, supports: [null, null], mainDiscs: [null, null, null], subDiscs: [null, null, null] });
const SAVED_KEY = 'sc:presets:v1';
const ids = (s: string | null) => (s ? s.split(',').map((x) => (x ? Number(x) : null)) : []);
const pad = (a: (number | null)[], n: number) => [...a, ...Array(n).fill(null)].slice(0, n);

type PickTarget = { kind: 'main' } | { kind: 'support'; i: number } | { kind: 'mainDisc'; i: number } | { kind: 'subDisc'; i: number };

export default function TeamBuilder() {
  const { data, error } = useData('trekkers', 'discs', 'builds', 'meta-usage', 'items');
  const col = useCollection();
  const [params, setParams] = useSearchParams();
  const [p, setP] = useState<Preset>(blank);
  const [pick, setPick] = useState<PickTarget | null>(null);
  const hasCollection = Object.keys(col.trekkers).length > 0 || Object.keys(col.discs).length > 0;
  const [ownedOnly, setOwnedOnly] = useState(hasCollection);
  const [saved, setSaved] = useState<Preset[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const cardRef = useRef<HTMLDivElement>(null);

  // Load from URL once
  useEffect(() => {
    const packed = params.get('p');
    if (packed) {
      try {
        const decoded = JSON.parse(LZString.decompressFromEncodedURIComponent(packed) || '');
        setP({ ...blank(), ...decoded });
        return;
      } catch {
        toast('That share link looks broken');
      }
    }
    const main = params.get('main');
    if (main) {
      setP({
        ...blank(),
        main: Number(main),
        supports: pad(ids(params.get('s')), 2),
        mainDiscs: pad(ids(params.get('d')), 3),
        subDiscs: pad(ids(params.get('sd')), 3),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setOwnedOnly(hasCollection); }, [hasCollection]);

  const tById = useMemo(() => indexBy(data?.trekkers || [], (t) => t.id), [data]);
  const dById = useMemo(() => indexBy(data?.discs || [], (d) => d.id), [data]);
  const main = p.main != null ? tById.get(p.main) : undefined;

  const suggestion = useMemo(() => {
    if (!data || !main) return null;
    return suggestTeam(main, { trekkers: data.trekkers, discs: data.discs, builds: data.builds, meta: data['meta-usage'], owned: col }, ownedOnly);
  }, [data, main, col, ownedOnly]);

  if (!data) return <Loading error={error} />;

  const supports = p.supports.map((id) => (id != null ? tById.get(id) : undefined));
  const mainDiscs = p.mainDiscs.map((id) => (id != null ? dById.get(id) : undefined));
  const subDiscs = p.subDiscs.map((id) => (id != null ? dById.get(id) : undefined));
  const usedT = [p.main, ...p.supports].filter((x): x is number => x != null);
  const usedD = [...p.mainDiscs, ...p.subDiscs].filter((x): x is number => x != null);

  const notes: Record<string, number> = {};
  subDiscs.forEach((d) => d && Object.entries(notesOf(d)).forEach(([n, v]) => (notes[n] = (notes[n] || 0) + v)));
  const demand = noteDemand(mainDiscs.filter(Boolean) as Disc[]);
  const harmony = harmonyStatus(mainDiscs.filter(Boolean) as Disc[], notes);

  const update = (fn: (q: Preset) => Preset) => setP((q) => fn(structuredClone(q)));
  const onPick = (item: Trekker | Disc) => {
    if (!pick) return;
    update((q) => {
      if (pick.kind === 'main') {
        q.main = item.id;
        q.supports = q.supports.map((s) => (s === item.id ? null : s));
      } else if (pick.kind === 'support') q.supports[pick.i] = item.id;
      else if (pick.kind === 'mainDisc') q.mainDiscs[pick.i] = item.id;
      else q.subDiscs[pick.i] = item.id;
      return q;
    });
    setPick(null);
  };

  const applySuggestion = () => {
    if (!suggestion) return;
    const pickId = <T extends { id: number }>(s: Swap<T>) => (s.pick ?? (ownedOnly ? null : s.ideal))?.item.id ?? null;
    update((q) => ({
      ...q,
      supports: pad(suggestion.supports.map(pickId), 2),
      mainDiscs: pad(suggestion.mainDiscs.map(pickId), 3),
      subDiscs: pad(suggestion.supportDiscs.map(pickId), 3),
    }));
    toast('Suggested team applied');
  };

  /** Put a recommended item into the first free slot of its kind. */
  const addRec = (kind: 'support' | 'mainDisc' | 'subDisc', id: number) =>
    update((q) => {
      const arr = kind === 'support' ? q.supports : kind === 'mainDisc' ? q.mainDiscs : q.subDiscs;
      if (arr.includes(id)) return q;
      const free = arr.indexOf(null);
      arr[free >= 0 ? free : arr.length - 1] = id;
      return q;
    });

  const shareUrl = () => {
    const packed = LZString.compressToEncodedURIComponent(JSON.stringify(p));
    return `${location.origin}${location.pathname}#/builder?p=${packed}`;
  };
  const share = async () => {
    const url = shareUrl();
    setParams({ p: LZString.compressToEncodedURIComponent(JSON.stringify(p)) }, { replace: true });
    try {
      await navigator.clipboard.writeText(url);
      toast('Share link copied');
    } catch {
      prompt('Copy this link:', url);
    }
  };
  const exportPng = async () => {
    if (!cardRef.current) return;
    try {
      const url = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: getComputedStyle(document.body).backgroundColor });
      const a = document.createElement('a');
      a.download = `${(p.name || main?.name || 'team').replace(/\W+/g, '-')}.png`;
      a.href = url;
      a.click();
    } catch {
      toast('Image export failed. Some artwork may not have loaded yet.');
    }
  };
  const save = () => {
    const name = p.name || `${main?.name ?? 'Team'} ${new Date().toLocaleDateString()}`;
    const next = [{ ...p, name }, ...saved.filter((s) => s.name !== name)].slice(0, 30);
    setSaved(next);
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    update((q) => ({ ...q, name }));
    toast('Preset saved in this browser');
  };
  const removeSaved = (name: string) => {
    const next = saved.filter((s) => s.name !== name);
    setSaved(next);
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  };

  const pickerTitle = pick?.kind === 'main' ? 'Choose your main (vanguard) trekker' : pick?.kind === 'support' ? 'Choose a support trekker' : pick?.kind === 'mainDisc' ? 'Choose a main disc' : 'Choose a support disc';

  return (
    <>
      <PageHead
        eyebrow="Teams"
        title="Team Builder"
        actions={
          <>
            <button className="btn" onClick={() => setP(blank())}>Clear</button>
            <button className="btn" onClick={save} disabled={!main}>Save</button>
            <button className="btn" onClick={exportPng} disabled={!main}><I.download width={16} /> PNG</button>
            <button className="btn primary" onClick={share} disabled={!main}><I.share width={16} /> Share link</button>
          </>
        }
      >
        Choose a main trekker and the builder recommends supports and discs, drawing on element and role synergy, community builds, leaderboard
        teams and Musical Note fit.{' '}
        {!hasCollection && (
          <>
            <Link className="link" to="/collection">Mark your collection</Link> to get recommendations from what you own.
          </>
        )}
      </PageHead>

      <div className="grid builder-grid">
        {/* ------------------------------------------------ preset card */}
        <div className="stack">
          <div className="preset-card" ref={cardRef}>
            <div className="row" style={{ marginBottom: 14 }}>
              <input
                className="input"
                style={{ flex: 1, fontFamily: 'var(--display)', fontWeight: 700, fontSize: '1.1rem', background: 'transparent', border: '1px solid transparent' }}
                placeholder={main ? `${main.name} team` : 'Untitled team'}
                value={p.name}
                onChange={(e) => update((q) => ({ ...q, name: e.target.value }))}
                aria-label="Team name"
              />
              <span className="tiny faint">{SITE.name}</span>
            </div>
            <div className="grid" style={{ gridTemplateColumns: '1.25fr 1fr 1fr', gap: 10 }}>
              <TrekkerSlot t={main} role="Main" onClick={() => setPick({ kind: 'main' })} onClear={() => update((q) => ({ ...q, main: null }))} owned={main ? !!col.trekkers[main.id] : undefined} />
              {supports.map((t, i) => (
                <TrekkerSlot key={i} t={t} role={`Support ${i + 1}`} onClick={() => setPick({ kind: 'support', i })} onClear={() => update((q) => { q.supports[i] = null; return q; })} owned={t ? !!col.trekkers[t.id] : undefined} />
              ))}
            </div>
            <div className="row mt" style={{ justifyContent: 'space-between' }}>
              <span className="eyebrow" style={{ margin: 0 }}>Main discs · Melody</span>
              <span className="eyebrow" style={{ margin: 0 }}>Support discs · Notes</span>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
              {mainDiscs.map((d, i) => (
                <DiscSlot key={`m${i}`} d={d} onClick={() => setPick({ kind: 'mainDisc', i })} onClear={() => update((q) => { q.mainDiscs[i] = null; return q; })} owned={d ? !!col.discs[d.id] : undefined} />
              ))}
              {subDiscs.map((d, i) => (
                <DiscSlot key={`s${i}`} d={d} sub onClick={() => setPick({ kind: 'subDisc', i })} onClear={() => update((q) => { q.subDiscs[i] = null; return q; })} owned={d ? !!col.discs[d.id] : undefined} />
              ))}
            </div>

            {(Object.keys(notes).length > 0 || Object.keys(demand).length > 0) && (
              <div className="mt">
                <div className="eyebrow">Musical notes</div>
                <div className="stack" style={{ gap: 6 }}>
                  {[...new Set([...Object.keys(demand), ...Object.keys(notes)])].map((n) => {
                    const have = notes[n] || 0;
                    const need = demand[n] || 0;
                    return (
                      <div key={n} className="row small" style={{ gap: 8 }}>
                        <span style={{ width: 150 }}><NoteChip name={n} n={have} items={data.items} /></span>
                        <div className="bar" style={{ flex: 1 }}><i style={{ width: `${need ? Math.min(100, (have / need) * 100) : 100}%`, background: need && have < need ? 'var(--warn)' : undefined }} /></div>
                        <span className="tiny faint" style={{ width: 90, textAlign: 'right' }}>{need ? `need ${need} for tier 1` : 'extra'}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="tiny faint" style={{ margin: '6px 0 0' }}>
                  Starting notes from support discs (max promotion) compared with what your main discs' Harmony skills need for tier 1. You collect more notes during a run.
                </p>
              </div>
            )}
          </div>

          {harmony.length > 0 && (
            <div className="panel">
              <h3>Harmony skills</h3>
              <div className="stack" style={{ gap: 8 }}>
                {harmony.map((h, i) => (
                  <div key={i} className="row small" style={{ gap: 10 }}>
                    <Img src={img.discSkill(h.skill.icon)} alt="" style={{ width: 30, height: 30 }} />
                    <div style={{ flex: 1 }}>
                      <strong>{h.skill.name}</strong> <span className="faint">· {h.disc.name}</span>
                      {h.next && (
                        <div className="tiny faint">
                          Next tier needs {Object.entries(h.next).map(([n, v]) => `${n.replace('Melody of ', '')} ${v}`).join(' + ')}
                        </div>
                      )}
                    </div>
                    <span className={`tag ${h.tier ? 'good' : ''}`}>Tier {h.tier}/{h.maxTier}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {saved.length > 0 && (
            <div className="panel">
              <h3>Saved presets</h3>
              <div className="stack" style={{ gap: 6 }}>
                {saved.map((s) => (
                  <div key={s.name} className="row" style={{ gap: 8 }}>
                    {s.main && <span className="portrait" style={{ width: 30, height: 30, borderRadius: 8 }}><Img src={img.face(s.main)} alt="" crop="face" /></span>}
                    <button className="btn ghost sm" style={{ flex: 1, justifyContent: 'flex-start' }} onClick={() => setP({ ...blank(), ...s })}>{s.name}</button>
                    <button className="btn ghost sm" onClick={() => removeSaved(s.name)} aria-label={`Delete ${s.name}`}><I.x width={14} /></button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ------------------------------------------- recommendations */}
        <div className="stack">
          {!main ? (
            <div className="panel center" style={{ padding: 36 }}>
              <I.wand width={34} style={{ color: 'var(--accent)' }} />
              <h2 className="mt">Pick a main trekker to get recommendations</h2>
              <p className="muted">Vanguards are the usual mains, but Versatile trekkers work too.</p>
              <button className="btn primary" onClick={() => setPick({ kind: 'main' })}>Choose main trekker</button>
            </div>
          ) : (
            suggestion && (
              <>
                <div className="panel">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <h2 style={{ margin: 0 }}>Recommendations for {main.name}</h2>
                    <button className="btn primary sm" onClick={applySuggestion}><I.wand width={14} /> Apply suggested team</button>
                  </div>
                  <div className="row mt small" style={{ gap: 14 }}>
                    <label className="row" style={{ gap: 6, cursor: 'pointer' }}>
                      <input type="checkbox" checked={ownedOnly} onChange={(e) => setOwnedOnly(e.target.checked)} /> Only what I own (show swaps)
                    </label>
                    <span className="faint">
                      Deals mostly <strong style={{ color: 'var(--text)' }}>{suggestion.profile.primary}</strong> damage · {suggestion.metaTeams ? `${suggestion.metaTeams} leaderboard teams analysed` : 'no leaderboard teams yet'}
                    </span>
                  </div>
                  {ownedOnly && !hasCollection && (
                    <p className="small mt" style={{ color: 'var(--warn)', marginBottom: 0 }}>
                      Your collection is empty, so there's nothing to swap in. <Link className="link" to="/collection">Mark what you own</Link>.
                    </p>
                  )}
                  <div className="row mt tiny" style={{ gap: 4 }}>
                    <span className="reason synergy">● synergy</span>
                    <span className="reason community">● community builds</span>
                    <span className="reason meta">● leaderboard meta</span>
                    <span className="reason notes">● disc / note fit</span>
                  </div>
                </div>

                <RecSection
                  title="Supports"
                  swaps={suggestion.supports}
                  more={suggestion.supportRanking}
                  ownedOnly={ownedOnly}
                  used={usedT}
                  image={(t: Trekker) => img.face(t.id)}
                  crop="face"
                  sub={(t: Trekker) => <><ElementBadge element={t.element} size={14} /> {t.class}</>}
                  onAdd={(id) => addRec('support', id)}
                />
                <RecSection
                  title="Main discs"
                  swaps={suggestion.mainDiscs}
                  more={suggestion.mainDiscRanking}
                  ownedOnly={ownedOnly}
                  used={usedD}
                  image={(d: Disc) => img.disc(d.id)}
                  sub={(d: Disc) => <><ElementBadge element={d.element} size={14} /> <Stars n={d.star} /></>}
                  onAdd={(id) => addRec('mainDisc', id)}
                />
                <RecSection
                  title="Support discs"
                  hint="Ranked by how well their notes unlock your main discs' Harmony skills"
                  swaps={suggestion.supportDiscs}
                  more={suggestion.supportDiscRanking}
                  ownedOnly={ownedOnly}
                  used={usedD}
                  image={(d: Disc) => img.disc(d.id)}
                  sub={(d: Disc) => <><ElementBadge element={d.element} size={14} /> <Stars n={d.star} /></>}
                  onAdd={(id) => addRec('subDisc', id)}
                />
              </>
            )
          )}
        </div>
      </div>

      {pick && (pick.kind === 'main' || pick.kind === 'support') && (
        <TrekkerPicker
          title={pickerTitle}
          items={data.trekkers}
          initialClass={pick.kind === 'main' ? 'Vanguard' : ''}
          exclude={usedT}
          onPick={onPick}
          onClose={() => setPick(null)}
        />
      )}
      {pick && (pick.kind === 'mainDisc' || pick.kind === 'subDisc') && (
        <DiscPicker title={pickerTitle} items={data.discs} exclude={usedD} onPick={onPick} onClose={() => setPick(null)} />
      )}
    </>
  );
}

function TrekkerSlot({ t, role, onClick, onClear, owned }: { t?: Trekker; role: string; onClick: () => void; onClear: () => void; owned?: boolean }) {
  return (
    <div className={`slot trekker ${t ? 'filled' : ''}`} onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick()} style={t ? { borderColor: `var(--${t.element.toLowerCase()})` } : undefined} aria-label={t ? `${role}: ${t.name}` : `Choose ${role}`}>
      <span className="role">{role}</span>
      {t ? (
        <>
          <Img src={img.head(t.id)} alt={t.name} crop="portrait" />
          <button className="btn sm x" onClick={(e) => { e.stopPropagation(); onClear(); }} aria-label="Remove"><I.x width={12} /></button>
          <div className="label row" style={{ justifyContent: 'center', gap: 6 }}>
            <ElementBadge element={t.element} size={16} /> {t.name}
            {owned === false && <span className="tiny" style={{ color: 'var(--warn)' }}>(not owned)</span>}
          </div>
        </>
      ) : (
        <span className="plus">+</span>
      )}
    </div>
  );
}

function DiscSlot({ d, sub, onClick, onClear, owned }: { d?: Disc; sub?: boolean; onClick: () => void; onClear: () => void; owned?: boolean }) {
  return (
    <div className={`slot disc ${d ? 'filled' : ''}`} onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick()} title={d ? `${d.name}${owned === false ? ' (not owned)' : ''}` : sub ? 'Add support disc' : 'Add main disc'} style={sub && !d ? { borderStyle: 'dotted' } : owned === false ? { borderColor: 'var(--warn)' } : undefined}>
      {d ? (
        <>
          <Img src={img.disc(d.id)} alt={d.name} />
          <button className="btn sm x" style={{ padding: 2 }} onClick={(e) => { e.stopPropagation(); onClear(); }} aria-label="Remove"><I.x width={10} /></button>
        </>
      ) : (
        <span className="plus" style={{ fontSize: '1.2rem' }}>+</span>
      )}
    </div>
  );
}

function Reasons({ reasons }: { reasons: Reason[] }) {
  return (
    <div>
      {reasons.slice(0, 4).map((r, i) => (
        <span key={i} className={`reason ${r.kind}`}>{r.text}</span>
      ))}
    </div>
  );
}

function RecSection<T extends { id: number; name: string }>({
  title,
  hint,
  swaps,
  more,
  ownedOnly,
  used,
  image,
  crop,
  sub,
  onAdd,
}: {
  title: string;
  hint?: string;
  swaps: Swap<T>[];
  more: Ranked<T>[];
  ownedOnly: boolean;
  used: number[];
  image: (t: T) => string;
  crop?: 'face';
  sub: (t: T) => React.ReactNode;
  onAdd: (id: number) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  const top = new Set(swaps.map((s) => s.ideal.item.id));
  const alternatives = more.filter((r) => !top.has(r.item.id) && (!ownedOnly || r.owned)).slice(0, 6);

  const Row = ({ r, swapFor }: { r: Ranked<T>; swapFor?: Ranked<T> }) => (
    <div className={`rec-row ${!r.owned && ownedOnly ? 'missing' : ''}`}>
      <Thumb src={image(r.item)} alt={r.item.name} crop={crop} size={52} />
      <div style={{ minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <strong>{r.item.name}</strong>
          <span className="tiny faint row" style={{ gap: 4 }}>{sub(r.item)}</span>
          {r.owned ? <span className="tag good">Owned</span> : <span className="tag">Not owned</span>}
        </div>
        {swapFor && <div className="swap-arrow">↳ swap for {swapFor.item.name}, which you don't own</div>}
        <Reasons reasons={r.reasons} />
      </div>
      <button className="btn sm" disabled={used.includes(r.item.id)} onClick={() => onAdd(r.item.id)}>
        {used.includes(r.item.id) ? 'In team' : 'Add'}
      </button>
    </div>
  );

  return (
    <section className="panel">
      <h3 style={{ marginBottom: 2 }}>{title}</h3>
      {hint && <p className="tiny faint">{hint}</p>}
      <div className="stack" style={{ gap: 8 }}>
        {swaps.map((s, i) =>
          s.pick && s.pick.item.id !== s.ideal.item.id ? (
            <Row key={i} r={s.pick} swapFor={s.ideal} />
          ) : s.pick ? (
            <Row key={i} r={s.pick} />
          ) : (
            <div key={i} className="rec-row missing">
              <Thumb src={image(s.ideal.item)} alt={s.ideal.item.name} crop={crop} size={52} />
              <div>
                <strong>{s.ideal.item.name}</strong> <span className="tag">Not owned</span>
                <div className="swap-arrow">You don't own anything close enough to swap in</div>
                <Reasons reasons={s.ideal.reasons} />
              </div>
              <button className="btn sm" onClick={() => onAdd(s.ideal.item.id)}>Add</button>
            </div>
          ),
        )}
      </div>
      {alternatives.length > 0 && (
        <>
          <button className="btn ghost sm mt" onClick={() => setShowMore((x) => !x)}>{showMore ? 'Hide' : 'Show'} alternatives</button>
          {showMore && (
            <div className="stack mt" style={{ gap: 8 }}>
              {alternatives.map((r) => <Row key={r.item.id} r={r} />)}
            </div>
          )}
        </>
      )}
    </section>
  );
}
