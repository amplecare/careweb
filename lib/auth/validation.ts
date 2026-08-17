/**
 * Legacy import path for auth validation schemas. The canonical home is now
 * `@/lib/validations/auth` (matches Prompt 4 + folder-by-concern convention).
 * This shim keeps existing call sites working without churn — new code
 * should import from the canonical path.
 */
export {
  signInSchema,
  signUpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type SignInInput,
  type SignUpInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from '@/lib/validations/auth';
