import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { QuizBlockData, SlideElement, ThemePalette } from '../types/deck';
import { QuizInlineEditField, QuizInlineEditTarget } from '../data/quizUtils';
import { getFontStack } from '../data/themes';
import { InteractiveMap } from './blocks/InteractiveMap';
import { BeforeAfterSlider } from './blocks/BeforeAfterSlider';
import { ClassroomQuiz } from './blocks/ClassroomQuiz';
import { BarChartBlock } from './blocks/BarChartBlock';
import { TimelineBlock } from './blocks/TimelineBlock';
import { wrapCustomInteractiveSrcdoc } from '../services/aiClient';

interface SlideElementViewProps {
  element: SlideElement;
  theme: ThemePalette;
  interactive?: boolean;
  isEditing?: boolean;
  onTextChange?: (text: string) => void;
  onBlurText?: () => void;
  /** Quiz inline editing (editor canvas only) */
  quizEditTarget?: QuizInlineEditTarget | null;
  onQuizDataChange?: (next: QuizBlockData, groupKey: string) => void;
  onQuizEditEnd?: () => void;
  onQuizRequestEdit?: (field: QuizInlineEditField, optionId?: string) => void;
  quizQuestionIndex?: number;
  onQuizQuestionIndexChange?: (index: number) => void;
  className?: string;
  style?: React.CSSProperties;
}

export function SlideElementView({
  element: el,
  theme,
  interactive = false,
  isEditing = false,
  onTextChange,
  onBlurText,
  quizEditTarget = null,
  onQuizDataChange,
  onQuizEditEnd,
  onQuizRequestEdit,
  quizQuestionIndex,
  onQuizQuestionIndexChange,
  className = '',
  style,
}: SlideElementViewProps) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    setImageFailed(false);
  }, [el.src]);
  const borderRadius =
    el.shapeKind === 'circle' || el.shapeKind === 'pill' ? 9999 : el.borderRadius ?? 0;

  if (el.type === 'shape') {
    return (
      <div
        className={`h-full w-full ${className}`}
        style={{
          background: el.background || theme.surface,
          borderRadius,
          border:
            el.borderWidth && el.borderWidth > 0
              ? `${el.borderWidth}px solid ${el.borderColor || theme.border}`
              : el.borderColor
              ? `1px solid ${el.borderColor}`
              : undefined,
          ...style,
        }}
      />
    );
  }

  if (el.type === 'image') {
    return (
      <div
        className={`h-full w-full overflow-hidden ${className}`}
        style={{ borderRadius, backgroundColor: el.background ?? theme.surfaceAlt, ...style }}
      >
        {el.src && !imageFailed ? (
          <img
            src={el.src}
            alt={el.alt || 'Slide image'}
            draggable={false}
            onError={() => setImageFailed(true)}
            className="h-full w-full select-none"
            style={{ objectFit: el.objectFit || 'cover' }}
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center text-[15px]"
            style={{ color: theme.textMuted }}
          >
            <span>{el.src && imageFailed ? 'Ảnh không tải được' : 'Chưa có ảnh'}</span>
            {el.imageQuery && (
              <span className="text-[11px] opacity-70">Từ khoá: {el.imageQuery}</span>
            )}
          </div>
        )}
      </div>
    );
  }

  if (el.type === 'chart' && el.chartData) {
    return (
      <div className={`h-full w-full ${className}`} style={{ borderRadius, ...style }}>
        <BarChartBlock data={el.chartData} theme={theme} />
      </div>
    );
  }

  if (el.type === 'timeline' && el.timelineData) {
    return (
      <div className={`h-full w-full ${className}`} style={{ borderRadius, ...style }}>
        <TimelineBlock data={el.timelineData} theme={theme} />
      </div>
    );
  }

  if (el.type === 'interactive-map' && el.mapData) {
    return (
      <div className={`h-full w-full ${className}`} style={{ borderRadius, ...style }}>
        <InteractiveMap
          title={el.mapData.title}
          subtitle={el.mapData.subtitle}
          regions={el.mapData.regions}
          theme={theme}
          interactive={interactive}
        />
      </div>
    );
  }

  if (el.type === 'interactive-compare' && el.compareData) {
    return (
      <div className={`h-full w-full ${className}`} style={{ borderRadius, ...style }}>
        <BeforeAfterSlider data={el.compareData} theme={theme} interactive={interactive} />
      </div>
    );
  }

  if (el.type === 'interactive-quiz' && el.quizData) {
    return (
      <div className={`h-full w-full ${className}`} style={{ borderRadius, ...style }}>
        <ClassroomQuiz
          data={el.quizData}
          theme={theme}
          interactive={interactive}
          editTarget={quizEditTarget}
          onDataChange={onQuizDataChange}
          onEditEnd={onQuizEditEnd}
          onRequestEdit={onQuizRequestEdit}
          questionIndex={quizQuestionIndex}
          onQuestionIndexChange={onQuizQuestionIndexChange}
        />
      </div>
    );
  }

  if (el.type === 'custom-interactive' && el.customInteractive) {
    const srcDoc = wrapCustomInteractiveSrcdoc(el.customInteractive.html, theme);
    return (
      <div
        className={`h-full w-full overflow-hidden ${className}`}
        style={{
          borderRadius: borderRadius || 16,
          backgroundColor: el.background || theme.surface,
          border:
            el.borderWidth && el.borderWidth > 0
              ? `${el.borderWidth}px solid ${el.borderColor || theme.border}`
              : `1px solid ${el.borderColor || theme.border}`,
          ...style,
        }}
      >
        <iframe
          title={el.customInteractive.title || 'Khối tương tác AI'}
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          className={`h-full w-full border-0 ${interactive ? 'pointer-events-auto' : 'pointer-events-none'}`}
        />
      </div>
    );
  }

  // Default: text element
  const textStyle: React.CSSProperties = {
    fontFamily: getFontStack(el.fontFamily || theme.bodyFont),
    fontSize: `${el.fontSize ?? 22}px`,
    fontWeight: el.fontWeight ?? 400,
    fontStyle: el.fontStyle || 'normal',
    color: el.color || theme.text,
    textAlign: el.textAlign || 'left',
    lineHeight: el.lineHeight ?? 1.4,
    letterSpacing: `${el.letterSpacing ?? 0}px`,
    background: el.background,
    borderRadius: borderRadius || undefined,
    padding: el.padding ? `${el.padding}px` : undefined,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    ...style,
  };

  if (isEditing) {
    return (
      <EditableTextDiv
        key="editing"
        text={el.text || ''}
        style={textStyle}
        className={className}
        onTextChange={onTextChange}
        onBlurText={onBlurText}
      />
    );
  }

  if (el.entrance === 'count-up' && interactive) {
    return <CountUpText text={el.text || ''} style={textStyle} className={className} />;
  }

  const useWordRoll = el.entrance === 'word-roll';

  return (
    <div key="viewing" className={`h-full w-full ${className}`} style={textStyle}>
      {useWordRoll ? renderWordSpans(el.text || '') : el.text || ''}
    </div>
  );
}

/** Splits a heading into masked word spans for the staggered "word-roll" reveal. */
function renderWordSpans(text: string): React.ReactNode {
  let wordIndex = 0;
  return text.split('\n').map((line, lineIdx) => (
    <React.Fragment key={`ln-${lineIdx}`}>
      {lineIdx > 0 && <br />}
      {line
        .split(/\s+/)
        .filter(Boolean)
        .map((word, wIdx) => {
          const d = wordIndex++;
          return (
            <React.Fragment key={`w-${lineIdx}-${wIdx}`}>
              {wIdx > 0 && ' '}
              <span className="mp-word">
                <span style={{ ['--d' as string]: d } as React.CSSProperties}>{word}</span>
              </span>
            </React.Fragment>
          );
        })}
    </React.Fragment>
  ));
}

interface CountParts {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
}

function parseCountParts(raw: string): CountParts | null {
  const m = raw.match(/^([^\d]*?)(\d[\d.,]*)([\s\S]*)$/);
  if (!m) return null;
  const rawNum = m[2];
  const trailing = rawNum.match(/[.,]+$/)?.[0] ?? '';
  const numStr = rawNum.replace(/[.,]+$/, '');
  if (!numStr) return null;
  const hasComma = numStr.includes(',');
  const hasDot = numStr.includes('.');
  let normalized = numStr;
  if (hasComma && hasDot) {
    if (numStr.lastIndexOf(',') > numStr.lastIndexOf('.')) {
      normalized = numStr.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = numStr.replace(/,/g, '');
    }
  } else if (hasComma) {
    const after = numStr.split(',')[1] ?? '';
    normalized = after.length <= 2 ? numStr.replace(',', '.') : numStr.replace(/,/g, '');
  } else if (hasDot) {
    const parts = numStr.split('.');
    const after = parts[parts.length - 1] ?? '';
    if (parts.length > 2 || after.length === 3) normalized = numStr.replace(/\./g, '');
  }
  const target = Number(normalized);
  if (!Number.isFinite(target)) return null;
  const decimals = normalized.includes('.') ? normalized.split('.')[1].length : 0;
  return {
    prefix: m[1] || '',
    target,
    decimals,
    suffix: trailing + (m[3] || ''),
  };
}

function formatCountValue(value: number, parts: CountParts): string {
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: parts.decimals,
    maximumFractionDigits: parts.decimals,
  });
}

/** Animated number counter used by the "count-up" entrance in Presenter mode. */
function CountUpText({
  text,
  style,
  className,
}: {
  text: string;
  style: React.CSSProperties;
  className?: string;
}) {
  const parts = useMemo(() => parseCountParts(text), [text]);
  const [display, setDisplay] = useState(() =>
    parts ? parts.prefix + formatCountValue(0, parts) + parts.suffix : text
  );

  useEffect(() => {
    if (!parts) {
      setDisplay(text);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(text);
      return;
    }
    let raf = 0;
    const started = performance.now();
    const duration = 1200;
    const tick = (now: number) => {
      const k = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      if (k >= 1) setDisplay(text);
      else setDisplay(parts.prefix + formatCountValue(parts.target * eased, parts) + parts.suffix);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [parts, text]);

  return (
    <div key="viewing" className={`h-full w-full ${className ?? ''}`} style={style}>
      {display}
    </div>
  );
}

/**
 * Uncontrolled contenteditable so React re-renders from deck updates never
 * reset the caret while typing Vietnamese diacritics.
 */
function EditableTextDiv({
  text,
  style,
  className,
  onTextChange,
  onBlurText,
}: {
  text: string;
  style: React.CSSProperties;
  className?: string;
  onTextChange?: (text: string) => void;
  onBlurText?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.innerText = text;
    node.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    // Only seed the initial text once when entering edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onInput={(e) => onTextChange?.(e.currentTarget.innerText)}
      onBlur={(e) => {
        onTextChange?.(e.currentTarget.innerText);
        onBlurText?.();
      }}
      onPaste={(e) => {
        e.preventDefault();
        const plain = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, plain);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`h-full w-full cursor-text outline-none ${className ?? ''}`}
      style={style}
    />
  );
}
