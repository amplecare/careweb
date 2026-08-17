/**
 * Reset-password page — landed on via the Supabase email link. Supabase Auth
 * sets the recovery session before redirecting here, so the `updatePassword`
 * Server Action can write the new password using `supabase.auth.updateUser`.
 */

import { AuthCard } from '@/components/ui/auth-card';
import { ResetPasswordForm } from '@/components/forms/reset-password-form';

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Choose a new password"
      subtitle="Make it strong — this protects your agency and your clients."
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
