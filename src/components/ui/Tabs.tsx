import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface Tab<T extends string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

interface TabsProps<T extends string> {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export const Tabs = <T extends string>({ tabs, value, onChange, className }: TabsProps<T>) => (
  <div
    role="tablist"
    aria-orientation="horizontal"
    className={cn('flex items-center gap-1 border-b border-border', className)}
  >
    {tabs.map((tab) => {
      const active = tab.value === value;
      return (
        <button
          key={tab.value}
          role="tab"
          type="button"
          aria-selected={active}
          disabled={tab.disabled}
          onClick={() => onChange(tab.value)}
          className={cn(
            'relative inline-flex items-center px-4 py-2 text-sm font-medium transition',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary',
            'disabled:cursor-not-allowed disabled:opacity-50',
            active
              ? 'text-text-primary'
              : 'text-text-secondary hover:text-text-primary',
          )}
        >
          {tab.label}
          {active ? (
            <span
              aria-hidden="true"
              className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent-primary"
            />
          ) : null}
        </button>
      );
    })}
  </div>
);
