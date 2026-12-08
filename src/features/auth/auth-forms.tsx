"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, MailCheck, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { authService } from "@/features/auth/auth-service";
import { OAuthButtons } from "@/features/auth/oauth-buttons";
import { useReducedMotionPreference } from "@/components/providers/accessibility-provider";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignupFormValues,
} from "@/features/auth/schemas";
import { showErrorToast } from "@/lib/toast-notifications";
import { useAuthStore } from "@/stores/auth-store";

function AuthHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-7">
      <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground">{description}</p>
    </div>
  );
}

function SubmitButton({ children, pending }: { children: string; pending: boolean }) {
  return (
    <Button className="w-full" size="lg" type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="animate-spin" size={17} /> : null}
      {pending ? "Please wait…" : children}
      {!pending ? <ArrowRight size={17} /> : null}
    </Button>
  );
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotionPreference();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (input: LoginFormValues) => {
    try {
      const payload = await authService.login(input);
      setAccessToken(payload.accessToken);
      await queryClient.invalidateQueries();
      if (payload.emailDeliveryStatus === "FAILED") {
        toast.warning("You’re signed in, but a security email could not be sent.");
      } else {
        toast.success("Welcome back.");
      }

      const next = searchParams.get("next");
      const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.replace(safeNext);
    } catch (error) {
      showErrorToast(error);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
    >
      <AuthHeading
        eyebrow="Sign in"
        title="Welcome back"
        description="Use your Zep Docx account to continue to your workspace."
      />
      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordField
            id="password"
            label=""
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register("password")}
          />
        </div>
        <SubmitButton pending={isSubmitting}>Sign in</SubmitButton>
      </form>
      <OAuthButtons />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Zep Docx?{" "}
        <Link href="/signup" className="font-semibold text-primary hover:underline">Create an account</Link>
      </p>
      <div className="mt-7 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck size={14} className="text-success" />
        Refresh credentials are held in a secure, HttpOnly cookie.
      </div>
    </motion.div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotionPreference();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (input: SignupFormValues) => {
    try {
      const payload = await authService.register(input);
      setAccessToken(payload.accessToken);
      await queryClient.invalidateQueries();
      if (payload.emailDeliveryStatus === "QUEUED") {
        toast.success("Account created. Your verification email is queued.");
      } else if (payload.emailDeliveryStatus === "ACCEPTED") {
        toast.success("Account created. Check your email to verify your address.");
      } else if (payload.emailDeliveryStatus === "FAILED") {
        toast.warning("Account created, but the verification email was not accepted.");
      } else {
        toast.info("Account created. Email delivery is currently disabled.");
      }
      router.replace("/dashboard");
    } catch (error) {
      showErrorToast(error);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
    >
      <AuthHeading
        eyebrow="Get started"
        title="Create your account"
        description="Set up your account to explore the connected profile and authentication features."
      />
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="firstName"
            label="First name"
            autoComplete="given-name"
            placeholder="Alex"
            error={errors.firstName?.message}
            {...register("firstName")}
          />
          <FormField
            id="lastName"
            label="Last name"
            autoComplete="family-name"
            placeholder="Morgan"
            error={errors.lastName?.message}
            {...register("lastName")}
          />
        </div>
        <FormField
          id="signupEmail"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordField
          id="signupPassword"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 15 characters"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <p className="text-xs leading-5 text-muted-foreground">
          Use 15–128 characters. Public registration creates a standard user account.
        </p>
        <SubmitButton pending={isSubmitting}>Create account</SubmitButton>
      </form>
      <OAuthButtons />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </motion.div>
  );
}

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const reduceMotion = useReducedMotionPreference();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }: ForgotPasswordFormValues) => {
    try {
      await authService.forgotPassword(email);
      setSubmitted(true);
    } catch (error) {
      showErrorToast(error);
    }
  };

  return (
    <div>
      <AuthHeading
        eyebrow="Password recovery"
        title="Reset your password"
        description="Enter the email address on your account. If it exists, the server will request reset instructions."
      />
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="sent"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="rounded-2xl border border-success/20 bg-success/5 p-5"
          >
            <MailCheck className="mb-3 text-success" size={24} />
            <h2 className="font-semibold">Check your inbox</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              If an account exists for that email, reset instructions have been requested.
            </p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="space-y-5"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <FormField
              id="recoveryEmail"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <SubmitButton pending={isSubmitting}>Request reset link</SubmitButton>
          </motion.form>
        )}
      </AnimatePresence>
      <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={15} /> Back to sign in
      </Link>
    </div>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ newPassword }: ResetPasswordFormValues) => {
    if (!token) return;
    try {
      await authService.resetPassword(token, newPassword);
      toast.success("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (error) {
      showErrorToast(error);
    }
  };

  return (
    <div>
      <AuthHeading
        eyebrow="Password recovery"
        title="Choose a new password"
        description="The link is single-use and expires after the configured reset window."
      />
      {!token ? (
        <div className="rounded-xl border border-warning/25 bg-warning/5 p-4 text-sm text-warning">
          This reset link is missing its token. Open the complete link from your email.
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <PasswordField
            id="newPassword"
            label="New password"
            autoComplete="new-password"
            placeholder="At least 15 characters"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <PasswordField
            id="newPasswordConfirm"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
          <SubmitButton pending={isSubmitting}>Update password</SubmitButton>
        </form>
      )}
      <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={15} /> Back to sign in
      </Link>
    </div>
  );
}

export function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);

  const onVerify = async () => {
    if (!token) return;
    setPending(true);
    try {
      await authService.verifyEmail(token);
      setVerified(true);
      toast.success("Your email address is verified.");
    } catch (error) {
      showErrorToast(error);
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <AuthHeading
        eyebrow="Email verification"
        title={verified ? "You’re all set" : "Confirm your email"}
        description={verified
          ? "Your account email has been verified."
          : "Confirm only after opening this page from the verification email you requested."}
      />
      <div className="rounded-2xl border bg-card p-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className={verified ? "mt-0.5 text-success" : "mt-0.5 text-primary"} size={20} />
          <div>
            <h2 className="text-sm font-semibold">{verified ? "Verification complete" : "One final step"}</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {token
                ? "The link is checked only after you confirm below."
                : "This link is missing its verification token. Open the complete link from your email."}
            </p>
          </div>
        </div>
        {token && !verified && (
          <Button className="mt-5 w-full" onClick={onVerify} disabled={pending}>
            {pending ? <LoaderCircle size={16} className="animate-spin" /> : null}
            Confirm email
          </Button>
        )}
      </div>
      <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        Continue to sign in <ArrowRight size={15} />
      </Link>
    </div>
  );
}
