import { Link } from 'react-router-dom';
import { useData } from '../lib/data';
import { img } from '../lib/assets';
import { daysUntil, monthName, parseBirthday } from '../lib/dates';
import { ElementBadge, Img, Loading, PageHead } from '../components/ui';

export default function Birthdays() {
  const { data, error } = useData('trekkers');
  if (!data) return <Loading error={error} />;
  const list = data.trekkers
    .map((t) => ({ t, b: parseBirthday(t.birthday) }))
    .filter((x) => x.b)
    .map((x) => ({ ...x, days: daysUntil(x.b!) }));
  const byMonth = Array.from({ length: 12 }, (_, m) => list.filter((x) => x.b!.month === m).sort((a, b) => a.b!.day - b.b!.day));
  const next = [...list].sort((a, b) => a.days - b.days).slice(0, 4);
  const thisMonth = new Date().getMonth();
  return (
    <>
      <PageHead eyebrow="Library" title="Birthdays">Every trekker birthday, by month. The next few are at the top.</PageHead>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', marginBottom: 24 }}>
        {next.map(({ t, days }) => (
          <Link key={t.id} to={`/trekkers/${t.id}`} className="panel row" style={{ gap: 12 }}>
            <span className="portrait" style={{ width: 56, height: 56, borderRadius: '50%' }}><Img src={img.face(t.id)} alt={t.name} crop="face" /></span>
            <div>
              <strong>{t.name}</strong>
              <div className="small muted">{t.birthday}</div>
              <div className="tiny" style={{ color: 'var(--accent)' }}>{days === 0 ? '🎂 Today!' : `in ${days} day${days > 1 ? 's' : ''}`}</div>
            </div>
          </Link>
        ))}
      </div>
      <div className="grid three">
        {byMonth.map((list, m) => (
          <section key={m} className="panel" style={m === thisMonth ? { borderColor: 'var(--accent)' } : undefined}>
            <h3>{monthName(m)}</h3>
            {!list.length && <div className="tiny faint">No birthdays</div>}
            <div className="stack" style={{ gap: 8 }}>
              {list.map(({ t, b }) => (
                <Link key={t.id} to={`/trekkers/${t.id}`} className="row" style={{ gap: 10 }}>
                  <span className="faint small" style={{ width: 22, textAlign: 'right' }}>{b!.day}</span>
                  <span className="portrait" style={{ width: 30, height: 30, borderRadius: '50%' }}><Img src={img.face(t.id)} alt="" crop="face" /></span>
                  <span>{t.name}</span>
                  <ElementBadge element={t.element} size={16} />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
