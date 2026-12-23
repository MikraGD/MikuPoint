import { QuizBlockData, QuizQuestion } from '../types/deck';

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
