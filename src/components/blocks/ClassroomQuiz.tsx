import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, ArrowRight } from 'lucide-react';
import { QuizBlockData, ThemePalette } from '../../types/deck';
import { getFontStack } from '../../data/themes';
import {
  fireConfetti,
  getQuizQuestions,
  updateQuizQuestionAt,
  type QuizInlineEditField,
  type QuizInlineEditTarget,
} from '../../data/quizUtils';

interface ClassroomQuizProps {
  data: QuizBlockData;
  theme: ThemePalette;
  interactive?: boolean;
  /** Editor-only: which question/option field is being edited inline on the canvas. */
  editTarget?: QuizInlineEditTarget | null;
  /** Editor-only: emit an updated quiz payload while typing inline. */
  onDataChange?: (next: QuizBlockData, groupKey: string) => void;
  /** Editor-only: finish inline editing (blur / Enter / Escape). */
  onEditEnd?: () => void;
  /** Editor-only: enter inline edit mode for a field on double-click. */
  onRequestEdit?: (field: QuizInlineEditField, optionId?: string) => void;
  /** Optional controlled question index (used by the editor to sync with the inspector). */
  questionIndex?: number;
  onQuestionIndexChange?: (index: number) => void;
}

export function ClassroomQuiz({
  data,
  theme,
  interactive = true,
  editTarget = null,
  onDataChange,
  onEditEnd,
  onRequestEdit,
  questionIndex,
  onQuestionIndexChange,
}: ClassroomQuizProps) {
  const questions = getQuizQuestions(data);
  const multi = questions.length > 1;
  const [qi, setQi] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const controlledQi = typeof questionIndex === 'number' ? questionIndex : qi;
  const safeQi = Math.max(0, Math.min(controlledQi, questions.length - 1));
  const current = questions[safeQi];
  const editing = Boolean(editTarget);
  const answered = selectedId !== null && !editing;
  const isCorrect = answered && selectedId === current.correctId;
  const compact = current.options.length > 4;
  const canEdit = Boolean(onDataChange);

  // Reset the picked answer when switching questions in a multi-question round.
  useEffect(() => {
    setSelectedId(null);
  }, [safeQi, current.id]);

  // Drop a picked answer if its option was deleted while editing.
  useEffect(() => {
    if (selectedId && !current.options.some((o) => o.id === selectedId)) {
      setSelectedId(null);
    }
  }, [selectedId, current.options]);

  const emitData = (next: QuizBlockData, groupKey: string) => {
    onDataChange?.(next, groupKey);
  };

  const emitQuestionPatch = (patch: Parameters<typeof updateQuizQuestionAt>[2], groupKey: string) => {
    emitData(updateQuizQuestionAt(data, safeQi, patch), groupKey);
  };

  const pick = (optId: string) => {
    if (!interactive || editing || answered) return;
    setSelectedId(optId);
    if (optId === current.correctId) {
      setScore((s) => s + 1);
      fireConfetti();
    }
  };

  const reset = () => {
    setSelectedId(null);
  };

  const nextQuestion = () => {
    setSelectedId(null);
    if (safeQi < questions.length - 1) {
      const nextIdx = safeQi + 1;
      if (onQuestionIndexChange) onQuestionIndexChange(nextIdx);
      else setQi(nextIdx);
    } else {
      if (onQuestionIndexChange) onQuestionIndexChange(0);
      else setQi(0);
      setScore(0);
    }
  };

  const requestEdit = (e: React.MouseEvent, field: QuizInlineEditField, optionId?: string) => {
    if (!onRequestEdit) return;
    e.stopPropagation();
    onRequestEdit(field, optionId);
  };

  return (
    <div
      className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-[inherit] border transition-colors ${
        compact ? 'p-7' : 'p-10'
      }`}
      style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          {editTarget?.field === 'badge' ? (
            <InlineQuizField
              value={data.badge || ''}
              onChange={(v) => emitData({ ...data, badge: v }, 'quiz-badge')}
              onDone={onEditEnd}
              placeholder="QUIZ LỚP HỌC"
              className="min-w-0 max-w-[280px] rounded-lg px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] focus:outline-none"
              style={{
                backgroundColor: theme.bg,
                color: theme.accent,
                border: `2px solid ${theme.accent}`,
              }}
              ariaLabel="Sửa nhãn quiz"
            />
          ) : (
            <span
              data-quiz-field="badge"
              onDoubleClick={(e) => requestEdit(e, 'badge')}
              className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] ${
                canEdit ? 'cursor-text' : ''
              }`}
              title={onRequestEdit ? 'Nhấp đúp để sửa nhãn quiz' : undefined}
              style={{ backgroundColor: `${theme.accent}1f`, color: theme.accent }}
            >
              {data.badge || 'CLASSROOM QUIZ'}
            </span>
          )}
          <div className="flex items-center gap-3">
            {multi && (
              <span
                className="rounded-full px-3 py-1 font-mono text-[12.5px] font-semibold"
                style={{ backgroundColor: theme.surfaceAlt, color: theme.text }}
              >
                Điểm: {score} / {questions.length}
              </span>
            )}
            {answered && interactive && !multi && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  reset();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition hover:opacity-80"
                style={{ borderColor: theme.border, color: theme.textMuted }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Làm lại</span>
              </button>
            )}
          </div>
        </div>

        {editTarget?.field === 'question' ? (
          <InlineQuizField
            multiline
            rows={2}
            value={current.question}
            onChange={(v) => emitQuestionPatch({ question: v }, `quiz-q${safeQi}-question`)}
            onDone={onEditEnd}
            placeholder="Nhập câu hỏi..."
            className="mt-4 w-full resize-none rounded-xl px-3 py-2 font-semibold leading-[1.28] focus:outline-none"
            style={{
              fontFamily: getFontStack(theme.headingFont),
              fontSize: compact ? 27 : 32,
              color: theme.text,
              backgroundColor: theme.bg,
              border: `2px solid ${theme.accent}`,
            }}
            ariaLabel="Sửa câu hỏi quiz"
          />
        ) : (
          <h3
            data-quiz-field="question"
            onDoubleClick={(e) => requestEdit(e, 'question')}
            className={`${compact ? 'mt-3 text-[27px]' : 'mt-5 text-[34px]'} font-semibold leading-[1.28] ${
              canEdit ? 'cursor-text' : ''
            }`}
            title={onRequestEdit ? 'Nhấp đúp để sửa câu hỏi' : undefined}
            style={{ fontFamily: getFontStack(theme.headingFont), color: theme.text }}
          >
            {multi ? `${safeQi + 1}. ` : ''}
            {current.question}
          </h3>
        )}
      </div>

      {/* Options */}
      <div className={`grid grid-cols-2 ${compact ? 'my-3 gap-2.5' : 'my-6 gap-4'}`}>
        {current.options.map((opt) => {
          const isPicked = selectedId === opt.id;
          const isRightOpt = opt.id === current.correctId;

          let bg = theme.bg;
          let border = theme.border;
          if (answered) {
            if (isRightOpt) {
              bg = 'rgba(16, 185, 129, 0.14)';
              border = '#10b981';
            } else if (isPicked && !isRightOpt) {
              bg = 'rgba(244, 63, 94, 0.14)';
              border = '#f43f5e';
            }
          }

          const badgeStyle: React.CSSProperties = {
            backgroundColor:
              answered && isRightOpt ? '#10b981' : answered && isPicked ? '#f43f5e' : theme.surfaceAlt,
            color: answered && (isRightOpt || isPicked) ? '#ffffff' : theme.accent,
          };

          if (editTarget?.field === 'option' && editTarget.optionId === opt.id) {
            return (
              <div
                key={opt.id}
                data-quiz-field="option"
                data-quiz-option-id={opt.id}
                onPointerDown={(e) => e.stopPropagation()}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 text-left ${
                  compact ? 'px-3.5 py-2.5' : 'px-5 py-4'
                }`}
                style={{ backgroundColor: theme.bg, borderColor: theme.accent, color: theme.text }}
              >
                <div className={`flex min-w-0 flex-1 items-center ${compact ? 'gap-2.5' : 'gap-4'}`}>
                  <span
                    className={`flex shrink-0 items-center justify-center rounded-xl font-bold ${
                      compact ? 'h-8 w-8 text-[13.5px]' : 'h-10 w-10 text-[16px]'
                    }`}
                    style={badgeStyle}
                  >
                    {opt.label}
                  </span>
                  <InlineQuizField
                    value={opt.text}
                    onChange={(v) =>
                      emitQuestionPatch(
                        {
                          options: current.options.map((o) =>
                            o.id === opt.id ? { ...o, text: v } : o
                          ),
                        },
                        `quiz-q${safeQi}-opt-${opt.id}`
                      )
                    }
                    onDone={onEditEnd}
                    selectAll
                    placeholder={`Đáp án ${opt.label}`}
                    className={`min-w-0 flex-1 rounded-lg px-2.5 py-1 font-medium leading-snug focus:outline-none ${
                      compact ? 'text-[16.5px]' : 'text-[20px]'
                    }`}
                    style={{
                      backgroundColor: theme.surface,
                      color: theme.text,
                      border: `1.5px solid ${theme.accent}`,
                    }}
                    ariaLabel={`Sửa đáp án ${opt.label}`}
                  />
                </div>
              </div>
            );
          }

          return (
            <button
              key={opt.id}
              type="button"
              data-quiz-field="option"
              data-quiz-option-id={opt.id}
              onDoubleClick={(e) => requestEdit(e, 'option', opt.id)}
              onClick={(e) => {
                if (!interactive || editing) return;
                e.stopPropagation();
                pick(opt.id);
              }}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 text-left transition ${
                compact ? 'px-3.5 py-2.5' : 'px-5 py-4'
              }`}
              title={onRequestEdit ? 'Nhấp đúp để sửa đáp án' : undefined}
              style={{ backgroundColor: bg, borderColor: border, color: theme.text }}
            >
              <div className={`flex items-center ${compact ? 'gap-2.5' : 'gap-4'}`}>
                <span
                  className={`flex shrink-0 items-center justify-center rounded-xl font-bold ${
                    compact ? 'h-8 w-8 text-[13.5px]' : 'h-10 w-10 text-[16px]'
                  }`}
                  style={badgeStyle}
                >
                  {opt.label}
                </span>
                <span className={`font-medium leading-snug ${compact ? 'text-[16.5px]' : 'text-[20px]'}`}>
                  {opt.text}
                </span>
              </div>
              {answered && isRightOpt && (
                <CheckCircle2 className={`shrink-0 text-emerald-500 ${compact ? 'h-5 w-5' : 'h-6 w-6'}`} />
              )}
              {answered && isPicked && !isRightOpt && (
                <XCircle className={`shrink-0 text-rose-500 ${compact ? 'h-5 w-5' : 'h-6 w-6'}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation feedback bar */}
      <div
        data-quiz-field="explanation"
        onDoubleClick={(e) => requestEdit(e, 'explanation')}
        className={`flex items-center justify-between gap-4 rounded-2xl border leading-relaxed ${
          compact ? 'min-h-[56px] px-4 py-2.5 text-[14px]' : 'min-h-[68px] px-5 py-3.5 text-[16px]'
        } ${canEdit && editTarget?.field !== 'explanation' ? 'cursor-text' : ''}`}
        title={onRequestEdit && editTarget?.field !== 'explanation' ? 'Nhấp đúp để sửa giải thích' : undefined}
        style={{
          backgroundColor:
            editTarget?.field === 'explanation'
              ? theme.bg
              : answered
              ? isCorrect
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(244, 63, 94, 0.1)'
              : theme.surfaceAlt,
          borderColor:
            editTarget?.field === 'explanation'
              ? theme.accent
              : answered
              ? isCorrect
                ? '#10b98166'
                : '#f43f5e66'
              : theme.border,
          color: theme.text,
        }}
      >
        {editTarget?.field === 'explanation' ? (
          <InlineQuizField
            multiline
            rows={2}
            value={current.explanation || ''}
            onChange={(v) => emitQuestionPatch({ explanation: v }, `quiz-q${safeQi}-explanation`)}
            onDone={onEditEnd}
            placeholder="Nhập giải thích đáp án đúng..."
            className="w-full resize-none rounded-lg px-2.5 py-1.5 leading-relaxed focus:outline-none"
            style={{
              backgroundColor: theme.surface,
              color: theme.text,
              border: `1.5px solid ${theme.accent}`,
              fontSize: compact ? 14 : 16,
            }}
            ariaLabel="Sửa giải thích quiz"
          />
        ) : answered ? (
          <span>
            <strong className={isCorrect ? 'text-emerald-500' : 'text-rose-500'}>
              {isCorrect ? 'Chính xác! ' : 'Chưa đúng rồi. '}
            </strong>
            {isCorrect
              ? current.explanation
              : `Đáp án đúng: ${current.options.find((o) => o.id === current.correctId)?.text ?? ''}${
                  current.explanation ? ` — ${current.explanation}` : ''
                }`}
          </span>
        ) : (
          <span style={{ color: theme.textMuted }}>
            {multi
              ? 'Chọn một đáp án — điểm sẽ được tính sau mỗi câu.'
              : 'Nhấn chọn một đáp án A / B / C / D để xem giải thích trực tiếp trên slide.'}
          </span>
        )}
        {answered && interactive && multi && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextQuestion();
            }}
            onDoubleClick={(e) => e.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-semibold transition hover:opacity-80"
            style={{ borderColor: theme.text, color: theme.text }}
          >
            {safeQi < questions.length - 1 ? (
              <>
                <span>Câu tiếp theo</span>
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Chơi lại</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Minimal uncontrolled-caret-safe inline field used when editing quiz text
 * directly on the canvas. Focus/caret is set once on mount so React re-renders
 * from live JSON updates never jump the caret while typing Vietnamese.
 */
function InlineQuizField({
  multiline = false,
  rows = 2,
  value,
  onChange,
  onDone,
  style,
  className = '',
  placeholder,
  selectAll = false,
  ariaLabel,
}: {
  multiline?: boolean;
  rows?: number;
  value: string;
  onChange: (value: string) => void;
  onDone?: () => void;
  style?: React.CSSProperties;
  className?: string;
  placeholder?: string;
  selectAll?: boolean;
  ariaLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const node = multiline ? areaRef.current : inputRef.current;
    if (!node) return;
    node.focus();
    if (node instanceof HTMLInputElement && selectAll) node.select();
    else node.setSelectionRange(node.value.length, node.value.length);
    // Focus and place the caret only on mount; typing updates must not move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.blur();
    }
  };

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const shared = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    onBlur: finish,
    onPointerDown: stop,
    onClick: stop,
    onDoubleClick: stop,
    onKeyDown: handleKeyDown,
    className,
    style,
    placeholder,
    spellCheck: false,
    'aria-label': ariaLabel,
  };

  if (multiline) {
    return <textarea ref={areaRef} rows={rows} {...shared} />;
  }
  return <input ref={inputRef} type="text" {...shared} />;
}
