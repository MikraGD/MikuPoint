import { ChartBlockData, ThemePalette } from '../../types/deck';
import { getFontStack } from '../../data/themes';

interface BarChartBlockProps {
  data: ChartBlockData;
  theme: ThemePalette;
}

const numberFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

export function formatChartValue(value: number): string {
  return numberFormatter.format(Number.isFinite(value) ? value : 0);
}

/**
 * Editorial horizontal bar chart block.
 * 100% self-contained (no chart library) so it renders identically in the
 * editor, presenter, thumbnails and exported HTML.
 */
export function BarChartBlock({ data, theme }: BarChartBlockProps) {
  const items = data.items ?? [];
  const max = Math.max(1, ...items.map((it) => Math.abs(Number(it.value) || 0)));
  const total = items.reduce((sum, it) => sum + (Number(it.value) || 0), 0);

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[inherit] border p-9"
      style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-6">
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
          {data.subtitle && (
            <p className="mt-1.5 text-[16px] leading-snug" style={{ color: theme.textMuted }}>
              {data.subtitle}
            </p>
          )}
        </div>
        {data.unit && (
          <div
            className="shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em]"
            style={{ borderColor: theme.border, color: theme.textMuted }}
          >
            Đơn vị: {data.unit}
          </div>
        )}
      </div>

      {/* Bars */}
      <div className="mt-7 flex flex-1 flex-col justify-center gap-4">
        {items.map((item, idx) => {
          const value = Number(item.value) || 0;
          const pct = Math.max(2.5, (Math.abs(value) / max) * 100);
          const barColor = item.color || theme.accent;
          const barOpacity = item.color ? 1 : Math.max(0.42, 1 - idx * 0.11);
          return (
            <div key={item.id} className="flex items-center gap-4">
              <div
                className="w-[186px] shrink-0 truncate text-right text-[16.5px] font-medium"
                style={{ color: theme.text }}
                title={item.label}
              >
                {item.label}
              </div>
              <div
                className="relative h-[34px] flex-1 overflow-hidden rounded-lg"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                {/* Subtle quarter grid ticks */}
                {[25, 50, 75].map((tick) => (
                  <span
                    key={tick}
                    className="pointer-events-none absolute inset-y-0 w-px"
                    style={{ left: `${tick}%`, backgroundColor: theme.border, opacity: 0.5 }}
                  />
                ))}
                <div
                  className="chart-bar-fill absolute inset-y-0 left-0 rounded-lg"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: barColor,
                    opacity: barOpacity,
                    animationDelay: `${idx * 80}ms`,
                  }}
                />
              </div>
              <div className="flex w-[132px] shrink-0 items-baseline justify-end gap-1.5 whitespace-nowrap">
                <span className="font-mono text-[18px] font-semibold tabular-nums" style={{ color: theme.text }}>
                  {formatChartValue(value)}
                </span>
                {data.unit && (
                  <span className="text-[12.5px] font-medium" style={{ color: theme.textMuted }}>
                    {data.unit}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div
            className="flex flex-1 items-center justify-center rounded-2xl border border-dashed text-[16px]"
            style={{ borderColor: theme.border, color: theme.textMuted }}
          >
            Thêm mục dữ liệu trong bảng Thuộc tính để vẽ biểu đồ.
          </div>
        )}
      </div>

      {/* Footer summary */}
      {items.length > 0 && (
        <div
          className="mt-5 flex items-center justify-between border-t pt-3.5 text-[12.5px]"
          style={{ borderColor: theme.border, color: theme.textMuted }}
        >
          <span>{items.length} hạng mục · Cao nhất: {formatChartValue(max)}{data.unit ? ` ${data.unit}` : ''}</span>
          <span>
            Tổng: <strong className="font-mono font-semibold" style={{ color: theme.text }}>{formatChartValue(total)}</strong>
            {data.unit ? ` ${data.unit}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}
