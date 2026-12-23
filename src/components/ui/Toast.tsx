import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  kind?: 'success' | 'error' | 'info';
}

export function ToastContainer({ toasts }: { toasts: ToastMessage[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[120] flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-ui-pop-in flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#232320]/95 px-3.5 py-2.5 text-[13px] text-[#f3f1ec] shadow-2xl backdrop-blur-md"
        >
          {t.kind === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          ) : t.kind === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-sky-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
