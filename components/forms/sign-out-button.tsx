'use client';

import { useTransition } from 'react';
import { signOut } from '@/lib/auth/actions';
import { Button } from '@/components/ui/button';

export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <form action={() => startTransition(() => signOut())}>
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
    </form>
  );
}
