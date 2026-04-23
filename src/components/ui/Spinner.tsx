import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cn('h-4 w-4 animate-spin text-text-secondary', className)} />
);

export const CenteredSpinner = ({ label }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-text-secondary">
    <Spinner className="h-5 w-5" />
    {label ? <span className="text-sm">{label}</span> : null}
  </div>
);
