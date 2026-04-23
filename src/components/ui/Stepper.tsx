import { type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export type StepStatus = 'pending' | 'active' | 'done';

interface Step {
  label: ReactNode;
  description?: ReactNode;
  status?: StepStatus;
}

interface StepperProps {
  steps: Step[];
  /** Index of the currently active step if the caller doesn't provide `status` per step. */
  current?: number;
  className?: string;
}

/**
 * Horizontal workflow stepper. RTL-aware via flex direction (the logical
 * start/end flips naturally, and the connector line is a flex child rather
 * than an absolute-positioned element).
 */
export const Stepper = ({ steps, current, className }: StepperProps) => (
  <ol className={cn('flex items-center gap-0', className)}>
    {steps.map((step, index) => {
      const status: StepStatus =
        step.status ??
        (current == null
          ? 'pending'
          : index < current
            ? 'done'
            : index === current
              ? 'active'
              : 'pending');

      const isLast = index === steps.length - 1;

      return (
        <li key={index} className="flex flex-1 items-center gap-0">
          <div className="flex items-center gap-3">
            <StepMark status={status} index={index} />
            <div className="min-w-0">
              <div
                className={cn(
                  'text-sm font-medium',
                  status === 'pending' ? 'text-text-secondary' : 'text-text-primary',
                )}
              >
                {step.label}
              </div>
              {step.description ? (
                <div className="text-xs text-text-secondary">{step.description}</div>
              ) : null}
            </div>
          </div>
          {!isLast ? <StepConnector status={status} /> : null}
        </li>
      );
    })}
  </ol>
);

const StepMark = ({ status, index }: { status: StepStatus; index: number }) => {
  const classes = {
    pending: 'border-border bg-bg-card text-text-secondary',
    active: 'border-accent-primary bg-accent-primary text-white',
    done: 'border-accent-success bg-accent-success text-white',
  }[status];

  return (
    <span
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
        classes,
      )}
      aria-current={status === 'active' ? 'step' : undefined}
    >
      {status === 'done' ? <Check className="h-4 w-4" /> : index + 1}
    </span>
  );
};

const StepConnector = ({ status }: { status: StepStatus }) => (
  <span
    aria-hidden="true"
    className={cn(
      'mx-3 h-px flex-1',
      status === 'done' ? 'bg-accent-success' : 'bg-border',
    )}
  />
);
