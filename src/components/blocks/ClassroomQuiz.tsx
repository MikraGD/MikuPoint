import { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, ArrowRight } from 'lucide-react';
import { QuizBlockData, ThemePalette } from '../../types/deck';
import { getFontStack } from '../../data/themes';
import { fireConfetti, getQuizQuestions } from '../../data/quizUtils';

interface ClassroomQuizProps {
  data: QuizBlockData;
  theme: ThemePalette;
  interactive?: boolean;
}

export function ClassroomQuiz({ data, theme, interactive = true }: ClassroomQuizProps) {
  const questions = getQuizQuestions(data);
  const multi = questions.length > 1;
  const [qi, setQi] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const safeQi = Math.min(qi, questions.length - 1);
  const current = questions[safeQi];
  const answered = selectedId !== null;
  const isCorrect = selectedId === current.correctId;

  const pick = (optId: string) => {
    if (!interactive || answered) return;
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
    if (safeQi < questions.length - 1) {
      setQi(safeQi + 1);
      setSelectedId(null);
    } else {
      setQi(0);
      setScore(0);
      setSelectedId(null);
    }
  };

  return (
    <div
      className="flex h-full w-full flex-col justify-between overflow-hidden rounded-[inherit] border p-10"
      style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span
            className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em]"
            style={{ backgroundColor: `${theme.accent}1f`, color: theme.accent }}
          >
            {data.badge || 'CLASSROOM QUIZ'}
          </span>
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

        <h3
          className="mt-5 text-[34px] font-semibold leading-[1.28]"
          style={{ fontFamily: getFontStack(theme.headingFont), color: theme.text }}
        >
          {multi ? `${safeQi + 1}. ` : ''}
          {current.question}
        </h3>
      </div>

      {/* Options */}
      <div className="my-6 grid grid-cols-2 gap-4">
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

          return (
            <button
              key={opt.id}
              type="button"
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                pick(opt.id);
              }}
              className="flex items-center justify-between gap-3 rounded-2xl border-2 px-5 py-4 text-left transition"
              style={{ backgroundColor: bg, borderColor: border, color: theme.text }}
            >
              <div className="flex items-center gap-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[16px] font-bold"
                  style={{
                    backgroundColor: answered && isRightOpt ? '#10b981' : answered && isPicked ? '#f43f5e' : theme.surfaceAlt,
                    color: answered && (isRightOpt || isPicked) ? '#ffffff' : theme.accent,
                  }}
                >
                  {opt.label}
                </span>
                <span className="text-[20px] font-medium leading-snug">{opt.text}</span>
              </div>
              {answered && isRightOpt && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />}
              {answered && isPicked && !isRightOpt && <XCircle className="h-6 w-6 shrink-0 text-rose-500" />}
            </button>
          );
        })}
      </div>

      {/* Explanation feedback bar */}
      <div
        className="flex min-h-[68px] items-center justify-between gap-4 rounded-2xl border px-5 py-3.5 text-[16px] leading-relaxed"
        style={{
          backgroundColor: answered
            ? isCorrect
              ? 'rgba(16, 185, 129, 0.1)'
              : 'rgba(244, 63, 94, 0.1)'
            : theme.surfaceAlt,
          borderColor: answered ? (isCorrect ? '#10b98166' : '#f43f5e66') : theme.border,
          color: theme.text,
        }}
      >
        {answered ? (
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
