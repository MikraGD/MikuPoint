import { QuizBlockData, QuizOption, QuizQuestion } from '../types/deck';

export const QUIZ_MIN_OPTIONS = 2;
export const QUIZ_MAX_OPTIONS = 6;

/** Field on a quiz block that can be edited inline directly on the canvas. */
export type QuizInlineEditField = 'badge' | 'question' | 'explanation' | 'option';

export interface QuizInlineEditTarget {
  field: QuizInlineEditField;
  optionId?: string;
}

/** Returns the question list for a quiz block, supporting both single and multi-question payloads. */
export function getQuizQuestions(data: QuizBlockData): QuizQuestion[] {
  if (Array.isArray(data.questions) && data.questions.length > 0) return data.questions;
  return [
    {
      id: 'q1',
      question: data.question,
      options: data.options ?? [],
      correctId: data.correctId,
      explanation: data.explanation,
    },
  ];
}

/** A, B, C... label for an option at the given position. */
export function quizOptionLabel(index: number): string {
  return String.fromCharCode(65 + Math.max(0, Math.min(25, index)));
}

/** True when the quiz uses the multi-question round payload. */
export function isMultiQuiz(data: QuizBlockData): boolean {
  return Array.isArray(data.questions) && data.questions.length > 0;
}

function normalizeOptionLabels(options: QuizOption[]): QuizOption[] {
  return options.map((opt, idx) => ({ ...opt, label: quizOptionLabel(idx) }));
}

/**
 * Applies a patch to one question, supporting both the single-question top-level
 * fields and the multi-question `questions` array. In multi mode the first
 * question is mirrored back to the legacy top-level fields for import/export parity.
 */
export function updateQuizQuestionAt(
  data: QuizBlockData,
  index: number,
  patch: Partial<QuizQuestion>
): QuizBlockData {
  if (isMultiQuiz(data)) {
    const source = data.questions!;
    const safeIdx = Math.max(0, Math.min(index, source.length - 1));
    const questions = source.map((q, i) => (i === safeIdx ? { ...q, ...patch } : q));
    const next: QuizBlockData = { ...data, questions };
    if (safeIdx === 0) {
      const first = questions[0];
      next.question = first.question;
      next.options = first.options;
      next.correctId = first.correctId;
      next.explanation = first.explanation ?? '';
    }
    return next;
  }
  const next: QuizBlockData = { ...data };
  if (patch.question !== undefined) next.question = patch.question;
  if (patch.options !== undefined) next.options = patch.options;
  if (patch.correctId !== undefined) next.correctId = patch.correctId;
  if (patch.explanation !== undefined) next.explanation = patch.explanation;
  return next;
}

/** Adds a new option (up to QUIZ_MAX_OPTIONS) and relabels A, B, C... sequentially. */
export function addQuizOptionToQuestion(question: QuizQuestion): QuizQuestion {
  const options = question.options ?? [];
  if (options.length >= QUIZ_MAX_OPTIONS) return question;
  const used = new Set(options.map((o) => o.id));
  let id = '';
  for (let i = 0; i < 26; i++) {
    const candidate = String.fromCharCode(97 + i);
    if (!used.has(candidate)) {
      id = candidate;
      break;
    }
  }
  if (!id) id = `opt-${Date.now().toString(36)}`;
  return {
    ...question,
    options: normalizeOptionLabels([...options, { id, label: '', text: 'Đáp án mới' }]),
  };
}

/**
 * Removes an option (down to QUIZ_MIN_OPTIONS). Keeps the correct answer pointing
 * at the same option; if that option was removed, falls back to the first option.
 */
export function removeQuizOptionFromQuestion(question: QuizQuestion, optionId: string): QuizQuestion {
  const options = question.options ?? [];
  if (options.length <= QUIZ_MIN_OPTIONS) return question;
  const remaining = options.filter((o) => o.id !== optionId);
  if (remaining.length === options.length) return question;
  const relabeled = normalizeOptionLabels(remaining);
  const correctId = relabeled.some((o) => o.id === question.correctId)
    ? question.correctId
    : relabeled[0].id;
  return { ...question, options: relabeled, correctId };
}

/** Small burst of confetti for correct answers (respects reduced motion). */
export function fireConfetti(count = 36): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#B85D3B', '#c9a45c', '#4f7d3f'];
  for (let j = 0; j < count; j++) {
    const d = document.createElement('i');
    d.style.cssText = `position:fixed;z-index:200;left:50%;top:55%;width:7px;height:11px;pointer-events:none;background:${colors[j % 3]}`;
    document.body.appendChild(d);
    const anim = d.animate(
      [
        { transform: 'none', opacity: 1 },
        {
          transform: `translate(${Math.random() * 500 - 250}px, ${Math.random() * 300 - 100}px) rotate(${
            Math.random() * 720
          }deg)`,
          opacity: 0,
        },
      ],
      { duration: 1300, easing: 'ease-out' }
    );
    anim.onfinish = () => d.remove();
  }
}
