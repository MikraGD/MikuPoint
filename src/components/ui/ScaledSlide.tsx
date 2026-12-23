import { useEffect, useRef, useState } from 'react';
import { Slide, ThemePalette } from '../../types/deck';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../../data/themes';
import { SlideElementView } from '../SlideElementView';

interface ScaledSlideProps {
  slide: Slide;
  theme: ThemePalette;
  className?: string;
}

/**
 * Renders a full 1280×720 slide scaled down to whatever width its container has.
 * Used for layout previews, presenter "next slide" preview, etc.
 */
export function ScaledSlide({ slide, theme, className = '' }: ScaledSlideProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setScale(el.clientWidth / STAGE_WIDTH);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`relative aspect-video w-full overflow-hidden ${className}`}
      style={{ backgroundColor: slide.background || theme.bg }}
    >
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `scale(${scale})`,
        }}
      >
        {slide.elements.map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.w,
              height: el.h,
              opacity: el.opacity ?? 1,
              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            }}
          >
            <SlideElementView element={el} theme={theme} />
          </div>
        ))}
      </div>
    </div>
  );
}
