import { useEffect, useState } from 'react';
import { img } from '../lib/assets';
import { I } from './icons';
import { Img } from './ui';

const VARIANTS: { v: string; label: string }[] = [
  { v: '01', label: 'Base' },
  { v: '02', label: 'Awakened' },
  { v: '03', label: 'Outfit' },
  { v: '04', label: 'Outfit 2' },
];

/** Tall full-art viewer for a trekker. Only shows the variants that actually exist. */
export function ArtGallery({ id, name, element }: { id: number; name: string; element: string }) {
  const [available, setAvailable] = useState<string[]>(['01']);
  const [cur, setCur] = useState('01');
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    let alive = true;
    setCur('01');
    setAvailable(['01']);
    // Probe which variants exist (missing ones 404).
    Promise.all(
      VARIANTS.map(
        ({ v }) =>
          new Promise<string | null>((res) => {
            const im = new Image();
            im.onload = () => res(v);
            im.onerror = () => res(null);
            im.src = img.art(id, v);
          }),
      ),
    ).then((r) => alive && setAvailable(r.filter(Boolean) as string[]));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setZoom(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);

  const label = VARIANTS.find((x) => x.v === cur)?.label;
  return (
    <div className="art-gallery">
      <button className="art-frame" style={{ ['--c' as string]: `var(--${element.toLowerCase()})` }} onClick={() => setZoom(true)} aria-label={`View ${name} ${label} art larger`}>
        <Img src={img.art(id, cur)} alt={`${name}: ${label} art`} crop="art" eager />
      </button>
      {available.length > 1 && (
        <div className="art-tabs" role="tablist" aria-label="Art variants">
          {VARIANTS.filter((x) => available.includes(x.v)).map((x) => (
            <button key={x.v} role="tab" aria-selected={cur === x.v} className={cur === x.v ? 'on' : ''} onClick={() => setCur(x.v)}>
              {x.label}
            </button>
          ))}
        </div>
      )}
      {zoom && (
        <div className="modal-back" style={{ alignItems: 'center', padding: 16 }} onClick={() => setZoom(false)}>
          <div className="art-zoom" onClick={(e) => e.stopPropagation()}>
            <img src={img.art(id, cur)} alt={`${name}: ${label} art`} />
            <button className="btn icon-btn art-close" onClick={() => setZoom(false)} aria-label="Close">
              <I.x width={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
