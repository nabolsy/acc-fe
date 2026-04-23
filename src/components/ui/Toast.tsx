import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

type Tone = 'success' | 'error' | 'warning' | 'info';

interface ToastInput {
  title?: string;
  description?: string;
  durationMs?: number;
}

interface ToastEntry extends ToastInput {
  id: string;
  tone: Tone;
  createdAt: number;
}

interface ToastContextValue {
  show: (tone: Tone, input: ToastInput | string) => string;
  success: (input: ToastInput | string) => string;
  error: (input: ToastInput | string) => string;
  warning: (input: ToastInput | string) => string;
  info: (input: ToastInput | string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION = 4000;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const show = useCallback(
    (tone: Tone, input: ToastInput | string): string => {
      const payload: ToastInput = typeof input === 'string' ? { title: input } : input;
      const duration = payload.durationMs ?? DEFAULT_DURATION;
      const id = crypto.randomUUID();
      setToasts((prev) => [
        ...prev,
        { id, tone, createdAt: Date.now(), ...payload },
      ]);
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
      return id;
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (input) => show('success', input),
      error: (input) => show('error', input),
      warning: (input) => show('warning', input),
      info: (input) => show('info', input),
      dismiss,
    }),
    [show, dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t) => clearTimeout(t));
      pending.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};

const TONE_META: Record<Tone, { icon: typeof CheckCircle2; color: string }> = {
  success: { icon: CheckCircle2, color: 'text-accent-success' },
  error: { icon: XCircle, color: 'text-accent-danger' },
  warning: { icon: AlertTriangle, color: 'text-accent-warning' },
  info: { icon: Info, color: 'text-accent-info' },
};

const ToastViewport = ({
  toasts,
  onDismiss,
}: {
  toasts: ToastEntry[];
  onDismiss: (id: string) => void;
}) => (
  <div
    className={cn(
      'pointer-events-none fixed top-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4',
      // RTL: anchor to start-side so it lands on the left in Arabic, right in English.
      'start-auto end-0',
    )}
  >
    {toasts.map((t) => (
      <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
    ))}
  </div>
);

const ToastCard = ({
  toast,
  onDismiss,
}: {
  toast: ToastEntry;
  onDismiss: (id: string) => void;
}) => {
  const { icon: Icon, color } = TONE_META[toast.tone];
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto flex items-start gap-3 rounded-card border border-border bg-bg-card p-3 shadow-lg"
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', color)} />
      <div className="min-w-0 flex-1">
        {toast.title ? (
          <div className="text-sm font-medium text-text-primary">{toast.title}</div>
        ) : null}
        {toast.description ? (
          <div className="mt-0.5 text-xs text-text-secondary">{toast.description}</div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="text-text-secondary transition hover:text-text-primary"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
