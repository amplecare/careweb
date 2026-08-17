import * as React from 'react';
import { cn } from '@/lib/utils';

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...rest }, ref) => (
  <label
    ref={ref}
    className={cn('mb-1.5 block text-sm font-medium text-slate-700', className)}
    {...rest}
  />
));
Label.displayName = 'Label';
