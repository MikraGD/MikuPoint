import { ThemePalette, TimelineBlockData } from '../../types/deck';
import { getFontStack } from '../../data/themes';

interface TimelineBlockProps {
  data: TimelineBlockData;
  theme: ThemePalette;
}

/**
 * Horizontal editorial timeline block with staggered milestone reveal.
 * Stays readable from 2 up to 6 milestones.
 */
export function TimelineBlock({ data, theme }: TimelineBlockProps) {
  const items = data.items ?? [];

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[inherit] border p-9"
      style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
    >
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          {data.badge && (
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-[11.5px] font-bold uppercase tracking-[0.14em]"
              style={{ backgroundColor: `${theme.accent}1f`, color: theme.accent }}
            >
              {data.badge}
            </span>
          )}
          <h3
            className="mt-3 text-[34px] font-semibold leading-[1.2]"
            style={{ fontFamily: getFontStack(theme.headingFont), color: theme.text }}
          >
            {data.title}
          </h3>
        </div>
        <span
          className="shrink-0 whitespace-nowrap text-[12.5px] font-medium uppercase tracking-[0.14em]"
          style={{ color: theme.textMuted }}
        >
          {items.length} cột mốc
        </span>
      </div>

      <div className="mt-8 flex flex-1 items-start">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div
              key={item.id}
              className="timeline-node relative flex min-w-0 flex-1 flex-col items-center px-2 text-center"
              style={{ animationDelay: `${idx * 110}ms` }}
            >
              {/* Time label */}
              <div
                className="flex h-[34px] items-center whitespace-nowrap text-[15px] font-bold uppercase tracking-[0.08em]"
                style={{ color: theme.accent, fontFamily: getFontStack('JetBrains Mono') }}
              >
                {item.time}
              </div>

              {/* Rail + dot */}
              <div className="relative flex h-9 w-full items-center justify-center">
                {idx > 0 && (
                  <span
                    className="absolute right-1/2 top-1/2 h-[2px] w-1/2 -translate-y-1/2"
                    style={{ backgroundColor: theme.border }}
                  />
                )}
                {!isLast && (
                  <span
                    className="absolute left-1/2 top-1/2 h-[2px] w-1/2 -translate-y-1/2"
                    style={{ backgroundColor: theme.border }}
                  />
                )}
                <span
                  className="relative z-10 h-[15px] w-[15px] rounded-full"
                  style={{
                    backgroundColor: theme.accent,
                    boxShadow: `0 0 0 4px ${theme.surface}, 0 0 0 6px ${theme.accent}55`,
                  }}
                />
              </div>

              {/* Milestone card */}
              <div
                className="mt-4 w-full rounded-2xl border px-3.5 py-3 text-left"
                style={{ backgroundColor: theme.surfaceAlt, borderColor: theme.border }}
              >
                <div
                  className="text-[19px] font-semibold leading-snug"
                  style={{ fontFamily: getFontStack(theme.headingFont), color: theme.text }}
                >
                  {item.title}
                </div>
                {item.description && (
                  <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: theme.textMuted }}>
                    {item.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div
            className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed text-[16px]"
            style={{ borderColor: theme.border, color: theme.textMuted }}
          >
            Thêm cột mốc trong bảng Thuộc tính để vẽ dòng thời gian.
          </div>
        )}
      </div>
    </div>
  );
}
