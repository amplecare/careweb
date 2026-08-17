/**
 * Input — text/email/password input primitive. Wraps the native element so
 * react-hook-form's `register()` spreads cleanly. Pairs with <Label> and
 * <FieldError> for full form rows.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, type = 'text', ...rest }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cn(
        'block h-11 w-full rounded-md border bg-white px-3 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-slate-100',
        invalid
          ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
          : 'border-slate-300 focus:border-brand-600',
        className,
      )}
      {...rest}
    />
  ),
);
Input.displayName = 'Input';
