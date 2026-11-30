import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { countdown, daysUntil, nextResets, parseBirthday } from '../lib/dates';
import { fmtDate, relTime } from '../lib/format';
import { useCollection } from '../lib/collection';
import { ElementBadge, Img, Loading, Stars, Tabs, useNow } from '../components/ui';
import { I } from '../components/icons';
import { NAV } from '../components/Layout';
import { BannerShowcase } from '../components/BannerShowcase';
import { SITE } from '../config';
import type { Banner, GameEvent } from '../lib/types';

export default function Home() {
  const { data, error } = useData('trekkers', 'events', 'banners', 'manifest', 'discs');
  const now = useNow(1000);
  const col = useCollection();
  const [evTab, setEvTab] = useState<'now' | 'next' | 'archive'>('now');

  const resets = nextResets(now);
  const todaySeed = Math.floor(now / 864e5);

  const derived = useMemo(() => {
    if (!data) return null;
    const t = Date.now();
    const status = (s: string, e: string) => (new Date(s).getTime() > t ? 'next' : new Date(e).getTime() < t ? 'archive' : 'now');
    const events = data.events.map((e) => ({ ...e, status: status(e.start, e.end) }));
    const banners = data.banners.map((b) => ({ ...b, status: status(b.startTime, b.endTime) }));
    const birthdays = data.trekkers
      .map((tr) => ({ tr, b: parseBirthday(tr.birthday) }))
      .filter((x) => x.b)
      .map((x) => ({ ...x, days: daysUntil(x.b!) }))
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);
    return { events, banners, birthdays };
  }, [data]);

  if (!data || !derived) return <Loading error={error} />;
  const totd = data.trekkers[todaySeed % data.trekkers.length];
  const ownedT = Object.keys(col.trekkers).length;
  const ownedD = Object.keys(col.discs).length;
  const evList = derived.events.filter((e) => e.status === evTab);
  if (evTab !== 'next') evList.sort((a, b) => (a.end < b.end ? (evTab === 'now' ? -1 : 1) : evTab === 'now' ? 1 : -1));

  return (
    <>
      <BannerShowcase banners={data.banners} trekkers={data.trekkers} discs={data.discs} />

      <section className="panel row" style={{ gap: 16, justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ minWidth: 240, flex: 1 }}>
          <strong style={{ fontFamily: 'var(--display)', fontSize: '1.1rem' }}>Welcome to {SITE.name}</strong>
          <div className="small muted">
            {data.manifest.trekkers} trekkers · {data.manifest.discs} discs · data synced {fmtDate(data.manifest.updated, true)}
          </div>
        </div>
        <div className="row">
          <Link className="btn primary" to="/builder">
            <I.wand width={16} /> Build a team
          </Link>
          <Link className="btn" to="/collection">
            <I.check width={16} /> My collection · {ownedT} trekkers, {ownedD} discs
          </Link>
          <Link className="btn ghost" to="/banners">
            All banners →
          </Link>
        </div>
      </section>

      <div className="grid three" style={{ marginBottom: 14 }}>
        <div className="panel">
          <div className="eyebrow">Daily reset</div>
          <div className="timer">{countdown(resets.daily - now)}</div>
          <div className="tiny faint">13:00 UTC-7 · {new Date(resets.daily).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} your time</div>
        </div>
        <div className="panel">
          <div className="eyebrow">Weekly reset</div>
          <div className="timer">{countdown(resets.weekly - now)}</div>
          <div className="tiny faint">Mondays · {new Date(resets.weekly).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</div>
        </div>
        <Link to={`/trekkers/${totd.id}`} className="panel row" style={{ gap: 14 }}>
          <span className="portrait" style={{ width: 64, height: 64 }}>
            <Img src={img.head(totd.id)} alt={totd.name} />
          </span>
          <div>
            <div className="eyebrow">Trekker of the day</div>
            <div className="row" style={{ gap: 6 }}>
              <strong style={{ fontSize: '1.1rem' }}>{totd.name}</strong>
              <ElementBadge element={totd.element} size={18} />
            </div>
            <div className="tiny faint">
              <Stars n={totd.star} /> {totd.class} · {totd.style}
            </div>
          </div>
        </Link>
      </div>

      <div className="grid two">
        <section className="panel">
          <h2>
            <I.calendar width={18} /> Events
            <Link to="/events" className="tiny faint" style={{ marginLeft: 'auto', fontWeight: 500 }}>
              Roadmap →
            </Link>
          </h2>
          <Tabs
            value={evTab}
            onChange={setEvTab}
            tabs={[
              { id: 'now', label: `On now (${derived.events.filter((e) => e.status === 'now').length})` },
              { id: 'next', label: 'Next up' },
              { id: 'archive', label: 'Archive' },
            ]}
          />
          <div className="stack">
            {evList.slice(0, evTab === 'archive' ? 6 : 5).map((e) => (
              <EventRow key={e.id} e={e} now={now} />
            ))}
            {!evList.length && <div className="empty small">{evTab === 'next' ? 'No upcoming events in the data yet.' : 'Nothing here right now.'}</div>}
          </div>
        </section>

        <section className="panel">
          <h2>
            <I.cake width={18} /> Birthdays
            <Link to="/birthdays" className="tiny faint" style={{ marginLeft: 'auto', fontWeight: 500 }}>
              All →
            </Link>
          </h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
            {derived.birthdays.map(({ tr, days }) => (
              <Link key={tr.id} to={`/trekkers/${tr.id}`} className="row" style={{ gap: 10, flexWrap: 'nowrap', minWidth: 0 }}>
                <span className="portrait" style={{ width: 44, height: 44, borderRadius: '50%' }}>
                  <Img src={img.head(tr.id)} alt={tr.name} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tr.name}</div>
                  <div className="tiny faint">
                    {tr.birthday} · {days === 0 ? '🎂 today' : `${days}d`}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="panel" style={{ gridColumn: '1 / -1' }}>
          <h2>
            <I.box width={18} /> Tools & calculators
          </h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 10 }}>
            {NAV.slice(1)
              .flatMap((g) => g.items)
              .filter((it) => it.desc)
              .slice(0, 10)
              .map((it) => {
                const Ic = I[it.icon];
                return (
                  <Link key={it.to} to={it.to} className="tool-card" style={{ padding: 12 }}>
                    <span className="ic" style={{ width: 34, height: 34 }}>
                      <Ic />
                    </span>
                    <div>
                      <h3>{it.label}</h3>
                      <p className="tiny">{it.desc}</p>
                    </div>
                  </Link>
                );
              })}
          </div>
        </section>
      </div>
    </>
  );
}

export function EventRow({ e, now }: { e: GameEvent & { status?: string }; now: number }) {
  const start = new Date(e.start).getTime();
  const end = new Date(e.end).getTime();
  const progress = Math.min(1, Math.max(0, (now - start) / (end - start)));
  return (
    <div className="row" style={{ gap: 12, alignItems: 'stretch' }}>
      {e.banner ? (
        <Img src={img.eventBanner(e.banner)} alt="" style={{ width: 120, height: 52, objectFit: 'cover', borderRadius: 8, background: 'var(--panel-2)', flex: 'none' }} />
      ) : (
        <span style={{ width: 120, height: 52, borderRadius: 8, background: 'var(--panel-2)', flex: 'none' }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
        <div className="tiny faint">
          {fmtDate(e.start)} – {fmtDate(e.end)} ·{' '}
          {start > now ? `starts ${relTime(start, now)}` : end < now ? `ended ${relTime(end, now)}` : `ends ${relTime(end, now)}`}
        </div>
        {start <= now && end >= now && (
          <div className="bar" style={{ marginTop: 6, height: 5 }}>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}

export function BannerRow({ b, now, upcoming }: { b: Banner; now: number; upcoming?: boolean }) {
  const end = new Date(b.endTime).getTime();
  const start = new Date(b.startTime).getTime();
  return (
    <div className="row" style={{ gap: 12 }}>
      <Img src={img.gacha(b.icon)} alt={b.name} style={{ width: 150, height: 75, objectFit: 'cover', borderRadius: 8, background: 'var(--panel-2)', flex: 'none' }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{b.name}</div>
        <div className="tiny faint">
          {b.type === 'character' ? 'Trekker banner' : 'Disc banner'} · {upcoming ? `starts ${relTime(start, now)}` : `ends ${relTime(end, now)}`}
        </div>
        <div className="row" style={{ gap: 4, marginTop: 4 }}>
          {b.rateUp5Star.map((r) => (
            <Link key={r.id} to={b.type === 'character' ? `/trekkers/${r.id}` : `/discs/${r.id}`} className="tag gold">
              ★5 {r.name}
            </Link>
          ))}
          {b.rateUp4Star.map((r) => (
            <span key={r.id} className="tag">
              ★4 {r.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
