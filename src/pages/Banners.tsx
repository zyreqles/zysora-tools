import { useState } from 'react';
import { useData } from '../lib/data';
import { Loading, PageHead, useNow } from '../components/ui';
import { BannerRow } from './Home';
import { fmtDate } from '../lib/format';

export default function Banners() {
  const { data, error } = useData('banners');
  const now = useNow(60000);
  const [type, setType] = useState<'all' | 'character' | 'disc'>('all');
  const [q, setQ] = useState('');
  if (!data) return <Loading error={error} />;
  const list = data.banners.filter(
    (b) =>
      (type === 'all' || b.type === type) &&
      (!q || [b.name, ...b.rateUp5Star.map((r) => r.name), ...b.rateUp4Star.map((r) => r.name)].some((s) => s.toLowerCase().includes(q.toLowerCase()))),
  );
  const groups = new Map<string, typeof list>();
  for (const b of list) {
    const k = new Date(b.startTime).toLocaleString(undefined, { month: 'long', year: 'numeric' });
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(b);
  }
  return (
    <>
      <PageHead eyebrow="Schedule" title="Banners">Every trekker and disc banner, newest first. Search for a name to see when it ran.</PageHead>
      <div className="filters">
        <input className="input" placeholder="Search trekker or disc…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240 }} />
        {(['all', 'character', 'disc'] as const).map((t) => (
          <button key={t} className={`chip ${type === t ? 'on' : ''}`} onClick={() => setType(t)}>
            {t === 'all' ? 'All' : t === 'character' ? 'Trekker banners' : 'Disc banners'}
          </button>
        ))}
      </div>
      <div className="stack">
        {[...groups.entries()].map(([month, bs]) => (
          <section key={month} className="panel">
            <h3>{month}</h3>
            <div className="stack">
              {bs.map((b) => {
                const live = new Date(b.startTime).getTime() <= now && new Date(b.endTime).getTime() >= now;
                return (
                  <div key={b.id}>
                    <BannerRow b={b} now={now} upcoming={new Date(b.startTime).getTime() > now} />
                    <div className="tiny faint" style={{ marginTop: 4 }}>
                      {fmtDate(b.startTime)} – {fmtDate(b.endTime)} {live && <span className="tag good">Live</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
