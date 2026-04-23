import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export const Card = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('rounded-card border border-border bg-bg-card shadow-sm', className)}
    {...props}
  >
    {children}
  </div>
);

interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}

export const CardHeader = ({ title, subtitle, action, className, children, ...props }: CardHeaderProps) => (
  <div
    className={cn('flex items-start justify-between gap-3 border-b border-border px-5 py-4', className)}
    {...props}
  >
    <div>
      {title ? <h3 className="text-base font-semibold text-text-primary">{title}</h3> : null}
      {subtitle ? <p className="text-sm text-text-secondary">{subtitle}</p> : null}
      {children}
    </div>
    {action ? <div>{action}</div> : null}
  </div>
);

export const CardBody = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('p-5', className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex items-center justify-end gap-2 border-t border-border px-5 py-3', className)}
    {...props}
  >
    {children}
  </div>
);
