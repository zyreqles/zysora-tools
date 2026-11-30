import { PageHead } from '../components/ui';
import { SITE } from '../config';

const CREDITS = [
  ['Stella Sora: characters, art, icons and game data', 'Yostar, Inc.', 'https://stellasora.yostar.net/'],
  ['Processed game data (ss-data)', 'AutumnVN', 'https://github.com/AutumnVN/ss-data'],
  ['Game assets mirror (ssassets)', 'AutumnVN', 'https://github.com/AutumnVN/ssassets'],
  ['Leaderboard tracker (ssleaderboard)', 'AutumnVN', 'https://github.com/AutumnVN/ssleaderboard'],
  ['Community builds (StellaDB)', 'AutumnVN & contributors', 'https://github.com/AutumnVN/stelladb'],
  ['Datamined data (StellaSoraData)', 'Hiro420', 'https://github.com/Hiro420/StellaSoraData'],
  ['Inspiration: KiyoStella', 'kyomi206', 'https://kiyostella.vercel.app/'],
  ['Inspiration: StellaBase', 'ennead', 'https://stella.ennead.cc/'],
  ['Stella Sora community wiki', 'Wiki contributors', 'https://stellasora.miraheze.org/wiki/Stella_Sora_Wiki'],
  ['Icons', 'Lucide (MIT)', 'https://lucide.dev/'],
];

export default function About() {
  return (
    <>
      <PageHead eyebrow="Site" title={`About ${SITE.name}`}>
        A fan-made toolkit for Stella Sora. It is not affiliated with or endorsed by Yostar. All game content belongs to its owners.
      </PageHead>
      <div className="grid two">
        <section className="panel">
          <h2>Credits</h2>
          <table className="data">
            <tbody>
              {CREDITS.map(([what, who, url]) => (
                <tr key={url}>
                  <td>{what}</td>
                  <td><a className="link" href={url} target="_blank" rel="noreferrer">{who}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel">
          <h2>How recommendations work</h2>
          <p className="muted small">When you choose a main trekker in the Team Builder, every candidate is scored on four signals. Each reason is shown next to its pick:</p>
          <ul className="muted small" style={{ paddingLeft: 18 }}>
            <li><strong style={{ color: 'var(--aqua)' }}>Synergy:</strong> same element, Support or Versatile role, and whether a support's potentials buff the damage type your main relies on (Auto Attack, Skill, Ultimate, Mark or Minion).</li>
            <li><strong style={{ color: 'var(--accent)' }}>Community builds:</strong> how often a pick appears in curated StellaDB builds for this main.</li>
            <li><strong style={{ color: 'var(--accent-2)' }}>Leaderboard meta:</strong> how often top-100 Boss Blitz and raid players pair them, across every tracked season.</li>
            <li><strong style={{ color: 'var(--ventus)' }}>Disc & note fit:</strong> main discs that boost your main's damage type and element, and support discs whose Musical Notes unlock those discs' Harmony skills.</li>
          </ul>
          <p className="muted small">
            With <em>Only what I own</em> turned on, anything you don't own is swapped for the most similar owned option (same element and role, overlapping buffs), and the original pick is still shown for reference.
          </p>
          <h2 className="mt">Privacy</h2>
          <p className="muted small">Your collection and saved presets stay in your browser's local storage. Nothing is sent to a server.</p>
          <h2 className="mt">Source & license</h2>
          <p className="muted small">
            Released under AGPL-3.0.
            {SITE.sourceUrl && <> <a className="link" href={SITE.sourceUrl} target="_blank" rel="noreferrer">View the source</a>.</>}
            {SITE.feedbackUrl && <> <a className="link" href={SITE.feedbackUrl} target="_blank" rel="noreferrer">Send feedback</a>.</>}
          </p>
        </section>
      </div>
    </>
  );
}
