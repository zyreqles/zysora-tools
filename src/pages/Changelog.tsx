import { PageHead } from '../components/ui';
import { useData } from '../lib/data';
import { fmtDate } from '../lib/format';

/** Add entries at the top when you ship changes. */
const LOG: { version: string; date: string; items: string[] }[] = [
  {
    version: '1.0.0',
    date: '2026-11-30',
    items: [
      'Trekker pages: tall full-art gallery with Base, Awakened and Outfit art (click to enlarge). The banner showcase uses the awakened art.',
      'Images fill their frames edge to edge. Game art ships with transparent padding, which is now cropped away (portraits, full art, monster icons, Monolith covers).',
      'Small round avatars use a face crop of the trekker portrait, sky background included.',
      'Dashboard: featured banner showcase. Each trekker banner sits next to its disc banner, coloured by the trekker\'s element, with live countdowns.',
      'Community builds now show the 3-trekker core team, with the guide\'s substitutes listed separately as alternates.',
      'First release: dashboard, trekker & disc database, emblems, enemies, Monolith, birthdays.',
      'Banners, events roadmap, raids, Boss Blitz, world boss and leaderboard rankings.',
      'Team Builder with share links, PNG export and saved presets.',
      'Collection tracker (saved in your browser, with export/import).',
      'Team recommendations for any main trekker: synergy, community builds, leaderboard meta and note fit, with owned-only swaps.',
      'Affinity and resource calculators.',
      'Game data refreshes automatically every day via GitHub Actions.',
    ],
  },
];

export default function Changelog() {
  const { data } = useData('manifest');
  return (
    <>
      <PageHead eyebrow="Site" title="Changelog">
        Site updates. Game data refreshes automatically; last sync {data ? fmtDate(data.manifest.updated, true) : '…'}.
      </PageHead>
      <div className="stack">
        {LOG.map((e) => (
          <section key={e.version} className="panel">
            <h2>
              v{e.version} <span className="tiny faint" style={{ fontWeight: 400 }}>{e.date}</span>
            </h2>
            <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}>
              {e.items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
