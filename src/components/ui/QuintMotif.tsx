import { ThemePalette } from '../../types/deck';

/** Crisp vector emblem nodding to each Quintuplet's signature accessory */
export function QuintMotif({
  motif,
  color = 'currentColor',
  size = 18,
}: {
  motif: ThemePalette['motif'];
  color?: string;
  size?: number;
}) {
  if (motif === 'headphones') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 13a8 8 0 0 1 16 0" />
        <rect x="3" y="13" width="4" height="6" rx="2" fill={color} fillOpacity="0.22" />
        <rect x="17" y="13" width="4" height="6" rx="2" fill={color} fillOpacity="0.22" />
      </svg>
    );
  }
  if (motif === 'butterfly') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} fillOpacity="0.22" stroke={color} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 12C9 6.5 3.5 6.5 3.5 11c0 3.2 3.2 4.5 6.2 2.8C7.8 16.5 8 19.5 10.2 19c1.2-.3 1.8-2.6 1.8-7Z" />
        <path d="M12 12c3-5.5 8.5-5.5 8.5-1 0 3.2-3.2 4.5-6.2 2.8 1.9 2.7 1.7 5.7-.5 5.2-1.2-.3-1.8-2.6-1.8-7Z" />
      </svg>
    );
  }
  if (motif === 'ribbon') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 13c-1.8-5.5-5-8.5-7-6.5s-.8 6 7 6.5Z" fill={color} fillOpacity="0.22" />
        <path d="M12 13c1.8-5.5 5-8.5 7-6.5s.8 6-7 6.5Z" fill={color} fillOpacity="0.22" />
        <circle cx="12" cy="14" r="2" fill={color} />
        <path d="m10.5 15.8-2 4.2M13.5 15.8l2 4.2" />
      </svg>
    );
  }
  if (motif === 'stars') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.6" strokeLinejoin="round">
        <path d="m9 4 1.3 2.8 3 .4-2.2 2.1.6 3L9 10.8 6.3 12.3l.6-3L4.7 7.2l3-.4L9 4Z" />
        <path d="m16.5 11.5.9 2 2.2.3-1.6 1.5.4 2.2-1.9-1-1.9 1 .4-2.2-1.6-1.5 2.2-.3.9-2Z" />
      </svg>
    );
  }
  // earring (Ichika)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="6" r="2.2" />
      <path d="M12 8.2V12" />
      <path d="M12 12c-2.6 2.8-3 5.2-1.5 7a2.4 2.4 0 0 0 3 0c1.5-1.8 1.1-4.2-1.5-7Z" fill={color} fillOpacity="0.28" />
    </svg>
  );
}

/** Studio brand mark: MikuPoint minimal slide + headphones silhouette */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="#1e2224" stroke="rgba(255,255,255,0.14)" />
      <path d="M7.5 14.5a6.5 6.5 0 0 1 13 0" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="6.5" y="14" width="3" height="5" rx="1.5" fill="#38bdf8" />
      <rect x="18.5" y="14" width="3" height="5" rx="1.5" fill="#38bdf8" />
      <path d="M12.2 12.6v5.2l4.4-2.6-4.4-2.6Z" fill="#f3f1ec" />
    </svg>
  );
}
