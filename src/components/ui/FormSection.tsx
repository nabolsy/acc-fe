import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface FormSectionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
}

/**
 * Labelled wrapper for a group of form fields. Used to break up large
 * multi-section forms (e.g. "Line Items", "Totals", "Delivery").
 */
export const FormSection = ({ title, description, className, children, ...props }: FormSectionProps) => (
  <section className={cn('space-y-3', className)} {...props}>
    <div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      {description ? <p className="text-xs text-text-secondary">{description}</p> : null}
    </div>
    <div className="space-y-3">{children}</div>
  </section>
);
