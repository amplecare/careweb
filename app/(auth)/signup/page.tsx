import Link from 'next/link';
import { AuthCard } from '@/components/ui/auth-card';
import { SignupForm } from '@/components/forms/signup-form';

export default function SignupPage() {
  return (
    <AuthCard
      wide
      title="Create your agency"
      subtitle="14-day free trial. No card required. Cancel any time."
      footer={
        <span>
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
