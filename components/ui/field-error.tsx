import * as React from 'react';
import { cn } from '@/lib/utils';

export interface FieldErrorProps extends React.HTMLAttributes<HTMLParagraphElement> {
  message?: string | undefined;
}

export function FieldError({ message, className, ...rest }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn('mt-1.5 text-xs font-medium text-red-600', className)}
      {...rest}
    >
      {message}
    </p>
  );
}
