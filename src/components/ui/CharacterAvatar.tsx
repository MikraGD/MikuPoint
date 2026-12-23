import { useEffect, useState } from 'react';
import { QuintId } from '../../types/deck';

export interface CharacterMeta {
  id: QuintId;
  name: string;
  shortRole: string;
  tagline: string;
  accent: string;
  accentSecondary: string;
  bgSoft: string;
  hair: string;
  hairShadow: string;
  themeId: 'quint-ichika' | 'quint-nino' | 'quint-miku' | 'quint-yotsuba' | 'quint-itsuki';
  pngPath: string;
}

export const CHARACTERS: Record<QuintId, CharacterMeta> = {
  ichika: {
    id: 'ichika',
    name: 'Ichika',
    shortRole: 'Chị cả · Thanh lịch',
    tagline: 'Cùng Ichika sắp xếp bố cục sắc sảo như một trang tạp chí.',
    accent: '#d96c87',
    accentSecondary: '#d9a441',
    bgSoft: '#351c24',
    hair: '#e6a59e',
    hairShadow: '#c77f7b',
    themeId: 'quint-ichika',
    pngPath: '/avatars/ichika.png',
  },
  nino: {
    id: 'nino',
    name: 'Nino',
    shortRole: 'Chị hai · Cá tính',
    tagline: 'Thuyết trình tự tin, nổi bật và đầy khí chất cùng Nino.',
    accent: '#c084fc',
    accentSecondary: '#f472b6',
    bgSoft: '#241438',
    hair: '#d581a8',
    hairShadow: '#a4547b',
    themeId: 'quint-nino',
    pngPath: '/avatars/nino.png',
  },
  miku: {
    id: 'miku',
    name: 'Miku',
    shortRole: 'Em ba · Tối giản',
    tagline: 'Chạy hoàn toàn trên trình duyệt — BYOK hoặc chỉ tạo Prompt miễn phí.',
    accent: '#38bdf8',
    accentSecondary: '#67e8f9',
    bgSoft: '#102430',
    hair: '#a8695e',
    hairShadow: '#7f4840',
    themeId: 'quint-miku',
    pngPath: '/avatars/miku.png',
  },
  yotsuba: {
    id: 'yotsuba',
    name: 'Yotsuba',
    shortRole: 'Em tư · Năng động',
    tagline: 'Năng lượng tươi sáng giúp bài giảng của bạn thật sống động!',
    accent: '#f07124',
    accentSecondary: '#2f9e44',
    bgSoft: '#2d2213',
    hair: '#df8252',
    hairShadow: '#b35c33',
    themeId: 'quint-yotsuba',
    pngPath: '/avatars/yotsuba.png',
  },
  itsuki: {
    id: 'itsuki',
    name: 'Itsuki',
    shortRole: 'Em út · Học thuật',
    tagline: 'Cấu trúc chặt chẽ, mạch lạc và chuẩn mực cùng Itsuki.',
    accent: '#d63e4a',
    accentSecondary: '#d99026',
    bgSoft: '#2f1518',
    hair: '#cc524b',
    hairShadow: '#993430',
    themeId: 'quint-itsuki',
    pngPath: '/avatars/itsuki.png',
  },
};

export const CHARACTER_LIST: CharacterMeta[] = [
  CHARACTERS.ichika,
  CHARACTERS.nino,
  CHARACTERS.miku,
  CHARACTERS.yotsuba,
  CHARACTERS.itsuki,
];

/** Clean illustrated SVG mascot avatar placeholder (automatically overridden if user adds PNG in /public/avatars/<name>.png) */
function CharacterSvg({ id, size }: { id: QuintId; size: number }) {
  const c = CHARACTERS[id];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className="h-full w-full select-none"
      role="img"
      aria-label={`Avatar ${c.name}`}
    >
      <defs>
        <radialGradient id={`bg-${id}`} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor={c.accent} stopOpacity="0.42" />
          <stop offset="100%" stopColor={c.bgSoft} stopOpacity="1" />
        </radialGradient>
        <clipPath id={`clip-${id}`}>
          <circle cx="70" cy="70" r="70" />
        </clipPath>
      </defs>

      <g clipPath={`url(#clip-${id})`}>
        {/* Soft tinted portrait backdrop */}
        <rect width="140" height="140" fill={`url(#bg-${id})`} />
        {/* Ambient bokeh halo */}
        <circle cx="108" cy="28" r="24" fill={c.accentSecondary} opacity="0.16" />
        <circle cx="28" cy="112" r="28" fill={c.accent} opacity="0.16" />

        {/* Back hair silhouette */}
        {id === 'ichika' && (
          <path d="M32 70 C30 34 110 34 108 70 L110 92 C98 86 42 86 30 92 Z" fill={c.hairShadow} />
        )}
        {id === 'nino' && (
          <path d="M26 68 C24 30 116 30 114 68 L120 128 L20 128 Z" fill={c.hairShadow} />
        )}
        {id === 'miku' && (
          <path d="M28 66 C26 30 114 30 112 66 L116 118 L24 118 Z" fill={c.hairShadow} />
        )}
        {id === 'yotsuba' && (
          <path d="M32 68 C30 32 110 32 108 68 L108 98 C94 90 46 90 32 98 Z" fill={c.hairShadow} />
        )}
        {id === 'itsuki' && (
          <path d="M25 66 C22 28 118 28 115 66 L122 132 L18 132 Z" fill={c.hairShadow} />
        )}

        {/* Uniform shoulders */}
        <path d="M34 140 C38 113 54 106 70 106 C86 106 102 113 106 140 Z" fill="#181b22" />
        {/* Crisp white sailor collar */}
        <path d="M46 112 L70 132 L94 112 L88 106 L70 118 L52 106 Z" fill="#f7f5f2" />
        {/* Neck ribbon tinted to character */}
        <path d="M62 118 L70 123 L78 118 L75 130 L70 126 L65 130 Z" fill={c.accent} />

        {/* Miku's signature headphones around neck */}
        {id === 'miku' && (
          <g>
            <path d="M48 108 C50 124 90 124 92 108" fill="none" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
            <rect x="44" y="102" width="11" height="16" rx="5" fill="#1f2937" stroke={c.accent} strokeWidth="2" />
            <rect x="85" y="102" width="11" height="16" rx="5" fill="#1f2937" stroke={c.accent} strokeWidth="2" />
            <circle cx="49.5" cy="110" r="2.2" fill={c.accent} />
            <circle cx="90.5" cy="110" r="2.2" fill={c.accent} />
          </g>
        )}

        {/* Neck */}
        <rect x="63" y="94" width="14" height="16" rx="5" fill="#fce4d6" />

        {/* Face */}
        <path
          d="M41 68 C41 44 99 44 99 68 C99 90 84 102 70 102 C56 102 41 90 41 68 Z"
          fill="#ffede2"
        />

        {/* Subtle blush */}
        <ellipse cx="52" cy="83" rx="6.5" ry="3.2" fill={c.accent} opacity="0.28" />
        <ellipse cx="88" cy="83" rx="6.5" ry="3.2" fill={c.accent} opacity="0.28" />

        {/* Eyes */}
        <g>
          {/* Left eye */}
          <ellipse cx="56" cy="73" rx="5.2" ry={id === 'miku' ? '5.4' : '6'} fill="#2b5a8c" />
          <ellipse cx="56" cy="71.5" rx="4.2" ry="3.6" fill={id === 'nino' ? '#4c1d95' : id === 'itsuki' ? '#1d4ed8' : '#0284c7'} opacity="0.7" />
          <circle cx="54.2" cy="70.5" r="2" fill="#ffffff" />
          <circle cx="57.8" cy="75.2" r="1" fill="#ffffff" opacity="0.9" />
          {/* Right eye */}
          <ellipse cx="84" cy="73" rx="5.2" ry={id === 'miku' ? '5.4' : '6'} fill="#2b5a8c" />
          <ellipse cx="84" cy="71.5" rx="4.2" ry="3.6" fill={id === 'nino' ? '#4c1d95' : id === 'itsuki' ? '#1d4ed8' : '#0284c7'} opacity="0.7" />
          <circle cx="82.2" cy="70.5" r="2" fill="#ffffff" />
          <circle cx="85.8" cy="75.2" r="1" fill="#ffffff" opacity="0.9" />
          {/* Gentle upper lashes */}
          <path d="M50 69 Q56 65.5 62 69" fill="none" stroke="#3b2626" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M78 69 Q84 65.5 90 69" fill="none" stroke="#3b2626" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Expression mouth */}
        {id === 'yotsuba' ? (
          <path d="M64 87 Q70 94 76 87 Z" fill="#e07a7a" stroke="#7f3b3b" strokeWidth="1.2" />
        ) : id === 'ichika' ? (
          <path d="M65 88 Q71 91.5 76 87" fill="none" stroke="#8a4b48" strokeWidth="1.7" strokeLinecap="round" />
        ) : id === 'miku' ? (
          <path d="M66.5 89 Q70 90.5 73.5 89" fill="none" stroke="#8a4b48" strokeWidth="1.6" strokeLinecap="round" />
        ) : (
          <path d="M65 88 Q70 91.8 75 88" fill="none" stroke="#8a4b48" strokeWidth="1.6" strokeLinecap="round" />
        )}

        {/* Front hair & bangs */}
        <path
          d="M34 66 C34 32 106 32 106 66 C100 54 92 50 86 64 C81 51 74 48 70 65 C65 49 56 50 52 64 C46 50 38 56 34 66 Z"
          fill={c.hair}
        />
        {/* Side framing locks */}
        <path
          d={
            id === 'miku'
              ? 'M34 60 C31 78 33 98 39 108 C42 96 42 78 44 64 Z'
              : id === 'ichika'
              ? 'M35 60 C34 74 36 86 41 92 C42 82 43 72 44 62 Z'
              : 'M34 60 C30 82 32 102 38 114 C42 98 42 80 44 64 Z'
          }
          fill={c.hair}
        />
        <path
          d={
            id === 'ichika'
              ? 'M105 60 C108 78 106 94 100 104 C98 92 98 76 96 62 Z'
              : 'M106 60 C110 82 108 102 102 114 C98 98 98 80 96 64 Z'
          }
          fill={c.hair}
        />

        {/* Hair shine arc */}
        <path
          d="M49 48 Q70 39 91 48"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.32"
        />

        {/* Signature Character Accessories */}
        {/* Ichika: Single pearl drop earring */}
        {id === 'ichika' && (
          <g>
            <circle cx="98" cy="84" r="2.2" fill="#d9a441" />
            <line x1="98" y1="86" x2="98" y2="91" stroke="#d9a441" strokeWidth="1.2" />
            <circle cx="98" cy="93.5" r="3.4" fill="#fff4f6" stroke="#d96c87" strokeWidth="1" />
          </g>
        )}

        {/* Nino: Twin butterfly ribbons */}
        {id === 'nino' && (
          <g>
            <g transform="translate(36, 48) rotate(-18)">
              <path d="M0 0 C-10 -9 -14 2 -2 5 C-11 10 -6 16 1 6 Z" fill="#1e1129" stroke={c.accent} strokeWidth="1.3" />
              <path d="M0 0 C10 -9 14 2 2 5 C11 10 6 16 -1 6 Z" fill="#1e1129" stroke={c.accent} strokeWidth="1.3" />
            </g>
            <g transform="translate(104, 48) rotate(18)">
              <path d="M0 0 C-10 -9 -14 2 -2 5 C-11 10 -6 16 1 6 Z" fill="#1e1129" stroke={c.accent} strokeWidth="1.3" />
              <path d="M0 0 C10 -9 14 2 2 5 C11 10 6 16 -1 6 Z" fill="#1e1129" stroke={c.accent} strokeWidth="1.3" />
            </g>
          </g>
        )}

        {/* Yotsuba: Iconic bunny-ear green ribbon */}
        {id === 'yotsuba' && (
          <g transform="translate(70, 34)">
            <path d="M-2 2 C-16 -24 -28 -22 -14 -2 C-6 6 -2 4 -2 2 Z" fill="#2f9e44" stroke="#1e6f2d" strokeWidth="1.5" />
            <path d="M2 2 C16 -24 28 -22 14 -2 C6 6 2 4 2 2 Z" fill="#2f9e44" stroke="#1e6f2d" strokeWidth="1.5" />
            <circle cx="0" cy="2" r="4.5" fill="#2f9e44" stroke="#1e6f2d" strokeWidth="1.5" />
          </g>
        )}

        {/* Itsuki: Signature ahoge + twin star hairpins */}
        {id === 'itsuki' && (
          <g>
            <path d="M70 37 C64 20 82 14 78 27" fill="none" stroke={c.hair} strokeWidth="4" strokeLinecap="round" />
            <g transform="translate(46, 56) scale(0.85)">
              <path d="M0 -8 L2.4 -2.6 L8.2 -2 L3.8 1.9 L5 7.6 L0 4.6 L-5 7.6 L-3.8 1.9 L-8.2 -2 L-2.4 -2.6 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1" />
            </g>
            <g transform="translate(94, 56) scale(0.85)">
              <path d="M0 -8 L2.4 -2.6 L8.2 -2 L3.8 1.9 L5 7.6 L0 4.6 L-5 7.6 L-3.8 1.9 L-8.2 -2 L-2.4 -2.6 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}

interface CharacterAvatarProps {
  character: QuintId;
  size?: number;
  ring?: boolean;
  className?: string;
}

export function CharacterAvatar({
  character,
  size = 132,
  ring = true,
  className = '',
}: CharacterAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CHARACTERS[character];

  useEffect(() => {
    setImgFailed(false);
  }, [character]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        boxShadow: ring
          ? `0 0 0 2px ${meta.accent}55, 0 18px 48px -12px ${meta.accent}44`
          : undefined,
      }}
    >
      {!imgFailed ? (
        <img
          key={meta.pngPath}
          src={meta.pngPath}
          alt={meta.name}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <CharacterSvg id={character} size={size} />
      )}
    </div>
  );
}
