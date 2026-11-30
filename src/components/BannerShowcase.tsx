import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { img } from '../lib/assets';
import { Img } from './ui';
import type { Banner, Disc, Trekker } from '../lib/types';

/**
 * Featured banners, StellaBase-style.
 * Slots are ordered: Trekker banner 1 → its disc banner → Trekker banner 2 → its disc banner …
 * Each slot is coloured by the trekker's element (disc slots use their paired trekker's element).
 */

const POSTER: Record<string, { bg: string; ink: string }> = {
  Ignis: { bg: '#ec5a32', ink: '#1a0f0b' },
  Aqua: { bg: '#3fa3ec', ink: '#08131c' },
  Terra: { bg: '#e8891f', ink: '#1a120a' },
  Ventus: { bg: '#3ec487', ink: '#08170f' },
  Lux: { bg: '#f2c531', ink: '#1a1507' },
  Umbra: { bg: '#9a6ae6', ink: '#120b1d' },
  None: { bg: '#b9bfd6', ink: '#12141c' },
};

interface Slot {
  banner: Banner;
  kind: 'trekker' | 'disc';
  element: string;
  status: 'now' | 'next';
}

export function buildSlots(banners: Banner[], trekkers: Trekker[], discs: Disc[], now: number): Slot[] {
  const tById = new Map(trekkers.map((t) => [t.id, t]));
  const dById = new Map(discs.map((d) => [d.id, d]));
  const status = (b: Banner): 'now' | 'next' | 'past' => {
    const s = +new Date(b.startTime);
    const e = +new Date(b.endTime);
    return s > now ? 'next' : e < now ? 'past' : 'now';
  };

  // Prefer live banners; if none are live, feature the next upcoming batch.
  let pool = banners.filter((b) => status(b) === 'now');
  if (!pool.length) {
    const upcoming = banners.filter((b) => status(b) === 'next').sort((a, b) => +new Date(a.startTime) - +new Date(b.startTime));
    const firstStart = upcoming[0]?.startTime;
    pool = upcoming.filter((b) => b.startTime === firstStart || +new Date(b.startTime) - +new Date(firstStart!) < 7 * 864e5);
  }

  const trekBanners = pool.filter((b) => b.type === 'character').sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime));
  const discBanners = pool.filter((b) => b.type !== 'character');
  const used = new Set<number>();
  const slots: Slot[] = [];

  for (const tb of trekBanners) {
    const t = tById.get(tb.rateUp5Star[0]?.id);
    const element = t?.element || tb.rateUp5Star[0]?.element || 'None';
    slots.push({ banner: tb, kind: 'trekker', element, status: status(tb) === 'next' ? 'next' : 'now' });
    // Pair: the disc banner whose featured 5★ disc is this trekker's signature disc.
    const pair = discBanners.find((db) => !used.has(db.id) && db.rateUp5Star.some((r) => t && dById.get(r.id)?.char.includes(t.name)));
    if (pair) {
      used.add(pair.id);
      slots.push({ banner: pair, kind: 'disc', element, status: status(pair) === 'next' ? 'next' : 'now' });
    }
  }
  for (const db of discBanners) {
    if (used.has(db.id)) continue;
    const d = dById.get(db.rateUp5Star[0]?.id);
    const owner = trekkers.find((t) => d?.char.includes(t.name));
    slots.push({ banner: db, kind: 'disc', element: owner?.element || d?.element || 'None', status: status(db) === 'next' ? 'next' : 'now' });
  }
  return slots;
}

function useTicker(ms: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Show the server-side calendar date from the ISO string (e.g. 2026-11-13T12:00+08:00 → NOV 13, 2026). */
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const fmt = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${MON[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : iso;
};

export function BannerShowcase({ banners, trekkers, discs }: { banners: Banner[]; trekkers: Trekker[]; discs: Disc[] }) {
  const now = useTicker(30000);
  const slots = useMemo(() => buildSlots(banners, trekkers, discs, Date.now()), [banners, trekkers, discs]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // Auto-advance every 8s unless hovered/focused or the user prefers reduced motion.
  useEffect(() => {
    if (slots.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (!pausedRef.current) setActive((a) => (a + 1) % slots.length);
    }, 8000);
    return () => clearInterval(t);
  }, [slots.length]);

  if (!slots.length) return null;
  const slot = slots[Math.min(active, slots.length - 1)];
  const b = slot.banner;
  const c = POSTER[slot.element] || POSTER.None;
  const isTrek = slot.kind === 'trekker';
  const target = +new Date(slot.status === 'now' ? b.endTime : b.startTime);
  const left = Math.max(0, target - now);
  const days = Math.floor(left / 864e5);
  const hrs = Math.floor((left % 864e5) / 36e5);
  const mins = Math.floor((left % 36e5) / 6e4);
  const five = b.rateUp5Star[0];
  const pad = (n: number) => String(n).padStart(2, '0');
  const linkFor = (id: number) => (isTrek ? `/trekkers/${id}` : `/discs/${id}`);
  const iconFor = (id: number) => (isTrek ? img.face(id) : img.disc(id));
  // Trekkers: awakened full art, falling back to the base portrait. Discs: the disc cover.
  const art = isTrek ? img.art(five.id, '02') : img.disc(five.id);
  const artFallback = isTrek ? img.art(five.id, '01') : undefined;

  return (
    <section
      className="showcase"
      style={{ ['--sc-bg' as string]: c.bg, ['--sc-ink' as string]: c.ink }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured banners"
    >
      <div className="sc-main" key={b.id}>
        <div className="sc-body">
          <div className="sc-tags">
            <span className="sc-tag solid">● {slot.status === 'now' ? 'ON NOW' : 'UP NEXT'}</span>
            <span className="sc-tag">期間限定 · LIMITED</span>
            <span className="sc-tag">
              {isTrek ? 'TREKKER' : 'DISC'} · {slot.element.toUpperCase()}
            </span>
          </div>
          <h2 className="sc-title">{b.name}</h2>
          <div className="sc-dates">
            <span>{fmt(b.startTime)}</span>
            <i />
            <span>{fmt(b.endTime)}</span>
          </div>
          <div className="sc-rates">
            {five && (
              <div>
                <div className="sc-label">★5 RATE-UP</div>
                <Link to={linkFor(five.id)} className="sc-five">
                  <span className="sc-coin big">
                    <Img src={iconFor(five.id)} alt="" crop={isTrek ? 'face' : undefined} />
                  </span>
                  <span>{five.name}</span>
                </Link>
              </div>
            )}
            {b.rateUp4Star.length > 0 && (
              <div>
                <div className="sc-label">★4 RATE-UP</div>
                <div className="row" style={{ gap: 6 }}>
                  {b.rateUp4Star.map((r) => (
                    <Link key={r.id} to={linkFor(r.id)} className="sc-coin" title={r.name}>
                      <Img src={iconFor(r.id)} alt={r.name} crop={isTrek ? 'face' : undefined} />
                    </Link>
                  ))}
                </div>
                <div className="sc-four-names">{b.rateUp4Star.map((r) => r.name).join(' · ')}</div>
              </div>
            )}
          </div>
        </div>
        <div className="sc-side">
          <div className="sc-ticket" aria-live="off">
            <div className="sc-label">{slot.status === 'now' ? 'ENDS IN' : 'STARTS IN'}</div>
            <div className="sc-count">
              <strong>{pad(days)}</strong>
              <small>DAYS</small>
              <strong>{pad(hrs)}</strong>
              <small>HRS</small>
              <strong>{pad(mins)}</strong>
              <small>MIN</small>
            </div>
          </div>
          <Link to={linkFor(five.id)} className={`sc-art ${isTrek ? 'full' : 'cover'}`} aria-label={`Open ${five.name}`}>
            <Img src={art} fallback={artFallback} alt={five.name} eager crop={isTrek ? 'art' : undefined} />
          </Link>
        </div>
      </div>
      <div className="sc-tabs" role="tablist">
        {slots.map((s, i) => {
          const sc = POSTER[s.element] || POSTER.None;
          return (
            <button
              key={s.banner.id}
              role="tab"
              aria-selected={i === active}
              className={i === active ? 'on' : ''}
              style={{ ['--tab-bg' as string]: sc.bg, ['--tab-ink' as string]: sc.ink }}
              onClick={() => setActive(i)}
            >
              <span className="num">{i + 1}</span>
              <span className="txt">
                <strong>{s.banner.name}</strong>
                <small>
                  {s.status === 'now' ? 'ON NOW' : 'UP NEXT'} · {s.kind === 'trekker' ? 'TREKKER' : 'DISC'}
                </small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
