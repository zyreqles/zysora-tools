import { useMemo, useState } from 'react';
import { useData } from '../lib/data';
import { fmtDate } from '../lib/format';
import { Loading, PageHead, Tabs, useNow } from '../components/ui';
import { EventRow } from './Home';

type Item = { id: string; lane: 'Events' | 'Trekker banners' | 'Disc banners'; name: string; start: number; end: number; color: string };

export default function Events() {
  const { data, error } = useData('events', 'banners');
  const now = useNow(60000);
  const [range, setRange] = useState<'3' | '6' | '12'>('6');
  const [tab, setTab] = useState<'timeline' | 'list'>('timeline');

  const items = useMemo<Item[]>(() => {
    if (!data) return [];
    const ev: Item[] = data.events.map((e) => ({ id: `e${e.id}`, lane: 'Events', name: e.name, start: +new Date(e.start), end: +new Date(e.end), color: 'var(--accent)' }));
    const bn: Item[] = data.banners.map((b) => ({
      id: `b${b.id}`,
      lane: b.type === 'character' ? 'Trekker banners' : 'Disc banners',
      name: b.rateUp5Star.map((r) => r.name).join(' / ') || b.name,
      start: +new Date(b.startTime),
      end: +new Date(b.endTime),
      color: `var(--${(b.rateUp5Star[0]?.element || 'none').toLowerCase()})`,
    }));
    return [...ev, ...bn];
  }, [data]);

  if (!data) return <Loading error={error} />;

  const months = Number(range);
  const start = new Date(now);
  start.setDate(1);
  start.setMonth(start.getMonth() - Math.ceil(months * 0.6));
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  const span = end.getTime() - start.getTime();
  const pos = (t: number) => ((t - start.getTime()) / span) * 100;
  const visible = items.filter((i) => i.end >= start.getTime() && i.start <= end.getTime());

  // pack each lane into rows without overlap
  const lanes = (['Events', 'Trekker banners', 'Disc banners'] as const).map((lane) => {
    const rows: Item[][] = [];
    for (const it of visible.filter((i) => i.lane === lane).sort((a, b) => a.start - b.start)) {
      const row = rows.find((r) => r[r.length - 1].end < it.start);
      if (row) row.push(it);
      else rows.push([it]);
    }
    return { lane, rows };
  });
  const monthTicks: Date[] = [];
  for (let d = new Date(start); d < end; d.setMonth(d.getMonth() + 1)) monthTicks.push(new Date(d));

  return (
    <>
      <PageHead eyebrow="Schedule" title="Events & Roadmap">
        Events and banners on one timeline. Times come from the game data and are shown in your local time zone.
      </PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'timeline', label: 'Timeline' }, { id: 'list', label: 'All events' }]} />
      {tab === 'timeline' ? (
        <>
          <div className="filters">
            {(['3', '6', '12'] as const).map((r) => (
              <button key={r} className={`chip ${range === r ? 'on' : ''}`} onClick={() => setRange(r)}>{r} months</button>
            ))}
          </div>
          <div className="timeline">
            <div className="inner">
              <div className="months">
                {monthTicks.map((m) => {
                  const next = new Date(m);
                  next.setMonth(next.getMonth() + 1);
                  return <div key={+m} style={{ width: `${pos(Math.min(+next, +end)) - pos(+m)}%` }}>{m.toLocaleString(undefined, { month: 'short', year: '2-digit' })}</div>;
                })}
              </div>
              {lanes.map(({ lane, rows }) => (
                <div key={lane} style={{ borderBottom: '1px solid var(--line)', padding: '4px 0' }}>
                  <div className="tiny faint" style={{ padding: '2px 8px' }}>{lane}</div>
                  {rows.map((row, ri) => (
                    <div key={ri} className="lane">
                      {row.map((it) => {
                        const l = Math.max(0, pos(it.start));
                        const r = Math.min(100, pos(it.end));
                        return (
                          <div key={it.id} className="bar-ev" title={`${it.name}\n${fmtDate(new Date(it.start).toISOString(), true)} – ${fmtDate(new Date(it.end).toISOString(), true)}`} style={{ left: `${l}%`, width: `${Math.max(0.5, r - l)}%`, background: it.color }}>
                            {it.name}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  {!rows.length && <div className="lane tiny faint" style={{ padding: '8px' }}>Nothing in this range</div>}
                </div>
              ))}
              {now >= start.getTime() && now <= end.getTime() && <div className="now" style={{ left: `${pos(now)}%` }} />}
            </div>
          </div>
        </>
      ) : (
        <div className="stack">
          {data.events.map((e) => (
            <div key={e.id} className="panel">
              <EventRow e={e} now={now} />
              {e.notes && (
                <details className="mt">
                  <summary className="small" style={{ cursor: 'pointer' }}>Event notes</summary>
                  <p className="small muted" style={{ whiteSpace: 'pre-line', marginTop: 8 }}>{e.notes}</p>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
