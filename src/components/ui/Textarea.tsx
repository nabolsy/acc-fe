import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, required, id, className, rows = 4, ...props }, ref) => {
    const textareaId = id ?? props.name;
    return (
      <div className="space-y-1">
        {label ? (
          <label htmlFor={textareaId} className="block text-sm font-medium text-text-primary">
            {label}
            {required ? <span className="ms-1 text-accent-danger">*</span> : null}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            'w-full rounded-lg border bg-bg-primary px-3 py-2 text-sm text-text-primary transition',
            'placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2',
            'focus-visible:ring-accent-primary focus-visible:ring-offset-1 focus-visible:ring-offset-bg-primary',
            'resize-y',
            error
              ? 'border-accent-danger focus-visible:ring-accent-danger'
              : 'border-border hover:border-border-strong',
            className,
          )}
          aria-invalid={error ? true : undefined}
          {...props}
        />
        {error ? (
          <p className="text-xs text-accent-danger">{error}</p>
        ) : hint ? (
          <p className="text-xs text-text-secondary">{hint}</p>
        ) : null}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
