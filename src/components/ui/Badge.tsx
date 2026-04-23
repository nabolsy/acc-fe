import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

const TONES: Record<Tone, string> = {
  success: 'bg-accent-success/15 text-accent-success border-accent-success/30',
  warning: 'bg-accent-warning/15 text-accent-warning border-accent-warning/30',
  danger: 'bg-accent-danger/15 text-accent-danger border-accent-danger/30',
  info: 'bg-accent-info/15 text-accent-info border-accent-info/30',
  neutral: 'bg-bg-secondary text-text-secondary border-border',
};

export const Badge = ({ tone = 'neutral', className, children, ...props }: BadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
      TONES[tone],
      className,
    )}
    {...props}
  >
    {children}
  </span>
);
