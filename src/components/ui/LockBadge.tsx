import { Lock } from 'lucide-react';

interface LockBadgeProps {
  label?: string;
  compact?: boolean;
}

export function LockBadge({ label = 'Pro', compact = false }: LockBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-[#d97757]/30 bg-[#d97757]/10 font-medium text-[#eab19c] ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10.5px]'
      }`}
    >
      <Lock className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} strokeWidth={2.2} />
      <span>{label}</span>
    </span>
  );
}
