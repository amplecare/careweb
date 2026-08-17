/**
 * AuthCard — title + body chrome for /login, /signup, /forgot-password etc.
 *
 * The outer page wrapping (full-height grid, side branding, footer) lives in
 * `app/(auth)/layout.tsx`; AuthCard just renders the heading, optional
 * subtitle, the form, and an optional footer link.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface AuthCardProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Render an extra-wide card body (used by signup which has more fields). */
  wide?: boolean;
}

export function AuthCard({ title, subtitle, children, footer, wide }: AuthCardProps) {
  return (
    <div className={cn('w-full', wide ? 'max-w-lg' : 'max-w-md', 'mx-auto')}>
      <div className="mb-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
        )}
      </div>

      <div className="mt-7">
        {children}
      </div>

      {footer && (
        <div className="mt-6 text-center text-sm text-slate-600">
          {footer}
        </div>
      )}
    </div>
  );
}
