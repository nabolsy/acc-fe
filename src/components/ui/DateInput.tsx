import { forwardRef, type InputHTMLAttributes } from 'react';

import { DatePicker } from './DatePicker';

interface DateInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'min' | 'max' | 'value' | 'onChange'> {
  label?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  value?: string | null;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  min?: string;
  max?: string;
}

/**
 * Thin alias over DatePicker. Preserves the historic <input type="date">
 * signature (value + onChange(e)→e.target.value) so existing callers
 * don't have to change. For new code prefer importing `DatePicker` for
 * clarity — it has the same props but a more explicit name.
 */
export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
  ({ value, onChange, ...rest }, ref) => (
    <DatePicker
      ref={ref}
      value={typeof value === 'string' ? value : undefined}
      onChange={onChange}
      {...rest}
    />
  ),
);

DateInput.displayName = 'DateInput';
