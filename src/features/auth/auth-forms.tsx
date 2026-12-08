"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { AuthSteps } from "@/components/shared/auth-steps";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { authService } from "@/features/auth/auth-service";
import { OAuthButtons } from "@/features/auth/oauth-buttons";
import {
  clearPendingAuthOtp,
  getPendingAuthOtpSnapshot,
  parsePendingAuthOtp,
  savePendingAuthOtp,
  subscribeToPendingAuthOtp,
  type AuthOtpMode,
  type PendingAuthOtp,
} from "@/features/auth/auth-otp-state";
import {
  forgotPasswordSchema,
  authOtpSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordFormValues,
  type AuthOtpFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignupFormValues,
} from "@/features/auth/schemas";
import type { EmailDeliveryStatus } from "@/types/api";
import { showErrorToast } from "@/lib/toast-notifications";
import { getErrorMessage, GraphQLRequestError } from "@/lib/graphql-client";
import { useAuthStore } from "@/stores/auth-store";
import { useCurrentUser, userQueryKeys } from "@/features/users/user-hooks";

function AuthHeading({
  eyebrow,
  title,
  description,
  level = "h1",
}: {
  eyebrow: string;
  title: string;
  description: string;
  level?: "h1" | "h2";
}) {
  const Heading = level;
  return (
    <div className="mb-5">
      <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
      <Heading className="text-3xl font-semibold tracking-tight">{title}</Heading>
      <p className="mt-2 text-sm leading-5 text-muted-foreground">{description}</p>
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

function notifyOtpDelivery(status: EmailDeliveryStatus) {
  if (status === "ACCEPTED") {
    toast.success("A verification code has been sent to your email.");
  } else if (status === "QUEUED") {
    toast.success("Your verification code is being sent. Check your inbox shortly.");
  } else if (status === "FAILED") {
    toast.warning("The code could not be sent. Please try resending it.");
  } else {
    toast.warning("Email delivery is unavailable. Please try again later.");
  }
}

function useAuthOtpChallenge(mode: AuthOtpMode) {
  const subscribe = useCallback((onChange: () => void) => subscribeToPendingAuthOtp(onChange), []);
  const getSnapshot = useCallback(() => getPendingAuthOtpSnapshot(mode), [mode]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const storedChallenge = useMemo(() => parsePendingAuthOtp(snapshot), [snapshot]);
  const [memoryChallenge, setMemoryChallenge] = useState<PendingAuthOtp | null>(null);
  const [dismissedChallengeId, setDismissedChallengeId] = useState<string | null>(null);
  const challenge = memoryChallenge ??
    (storedChallenge?.challengeId === dismissedChallengeId ? null : storedChallenge);
  const showOtpStep = challenge !== null;
  const [resending, setResending] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!snapshot || storedChallenge) return;
    clearPendingAuthOtp(mode);
    toast.warning("The saved verification step was invalid. Please start again.");
  }, [mode, snapshot, storedChallenge]);



  useEffect(() => {
    if (!resendAvailableAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [resendAvailableAt]);

  const begin = (next: PendingAuthOtp, status: EmailDeliveryStatus) => {
    setMemoryChallenge(next);
    setDismissedChallengeId(null);
    if (!savePendingAuthOtp(mode, next)) {
      toast.warning("This tab could not save your verification step. Keep it open until you verify.");
    }
    setNow(Date.now());
    setResendAvailableAt(status === "ACCEPTED" || status === "QUEUED" ? Date.now() + 60_000 : 0);
    notifyOtpDelivery(status);
  };

  const clear = () => {
    const currentChallengeId = challenge?.challengeId;
    if (!clearPendingAuthOtp(mode)) {
      toast.warning("This tab could not clear the saved verification step.");
    }
    setMemoryChallenge(null);
    setDismissedChallengeId(currentChallengeId ?? null);
    setResendAvailableAt(0);
  };

  const resend = async () => {
    if (!challenge || resending || now < resendAvailableAt) return;
    setResending(true);
    setNow(Date.now());
    try {
      const result = await authService.resendAuthOtp(challenge.challengeId);
      setResendAvailableAt(Date.now() + 60_000);
      notifyOtpDelivery(result.emailDeliveryStatus);
    } catch (error) {
      setResendAvailableAt(Date.now() + 60_000);
      showErrorToast(error);
    } finally {
      setResending(false);
    }
  };

  return {
    begin,
    challenge,
    clear,
    resend,
    resendWaitSeconds: now === 0 ? 0 : Math.max(0, Math.ceil((resendAvailableAt - now) / 1000)),
    resending,
    showOtpStep,
  };
}

function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  const visible = name.length > 2 ? name.slice(0, 2) : name.slice(0, 1);
  return `${visible}${"*".repeat(Math.max(2, name.length - visible.length))}@${domain}`;
}

export function AuthOtpStep({
  mode,
  challenge,
  resending,
  resendWaitSeconds,
  onResend,
  onStartOver,
  onVerify,
  inWorkspace = false,
}: {
  mode: AuthOtpMode | "recovery" | "email" | "change";
  challenge: PendingAuthOtp;
  resending: boolean;
  resendWaitSeconds: number;
  onResend: () => void;
  onStartOver: () => void;
  onVerify: (code: string) => Promise<void>;
  inWorkspace?: boolean;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const { control, handleSubmit, setError, clearErrors, reset, formState: { errors, isSubmitting } } = useForm<AuthOtpFormValues>({
    resolver: zodResolver(authOtpSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (errors.code?.type === "server") inputs.current[0]?.focus();
  }, [errors.code]);

  const submit = async ({ code }: AuthOtpFormValues) => {
    try {
      await onVerify(code);
    } catch (error) {
      if (error instanceof GraphQLRequestError && error.message === "Invalid or expired verification code") {
        reset({ code: "" });
        setError("code", { type: "server", message: "That code is incorrect or expired. Check your email and try again." });
      } else {
        setError("code", { type: "server", message: getErrorMessage(error) });
      }
    }
  };

  return (
    <div>
      <AuthHeading
        level={inWorkspace ? "h2" : "h1"}
        eyebrow={mode === "recovery" ? "Step 2 of 3" : mode === "login" ? "Email verification" : "Step 2 of 2"}
        title="Check your email"
        description={mode === "recovery"
          ? `If that address is eligible for a password reset, check ${maskEmail(challenge.email)} for a six-digit code.`
          : `Enter the six-digit code for ${maskEmail(challenge.email)}. The code expires and can only be used once.`}
      />
      <form className="space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="authOtpDigit0">Verification code</label>
          <Controller
            control={control}
            name="code"
            render={({ field, fieldState }) => (
              <div>
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2" role="group" aria-label="6-digit verification code">
                  {Array.from({ length: 6 }, (_, index) => (
                    <input
                      key={index}
                      ref={(element) => {
                        inputs.current[index] = element;
                        if (index === 0) field.ref(element);
                      }}
                      id={`authOtpDigit${index}`}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      autoFocus={index === 0}
                      maxLength={index === 0 ? 6 : 1}
                      aria-label={`Digit ${index + 1}`}
                      aria-invalid={Boolean(fieldState.error)}
                      aria-describedby={fieldState.error ? "authOtpCode-error" : undefined}
                      value={field.value[index] ?? ""}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, "");
                        if (!digits) {
                          field.onChange(`${field.value.slice(0, index)}${field.value.slice(index + 1)}`);
                          if (fieldState.error?.type === "server") clearErrors("code");
                          return;
                        }
                        const next = digits.length > 1
                          ? digits.slice(0, 6)
                          : `${field.value.slice(0, index)}${digits}${field.value.slice(index + 1)}`.slice(0, 6);
                        field.onChange(next);
                        if (fieldState.error?.type === "server") clearErrors("code");
                        inputs.current[Math.min(index + digits.length, 5)]?.focus();
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Backspace" && !field.value[index] && index > 0) {
                          inputs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowLeft" && index > 0) {
                          inputs.current[index - 1]?.focus();
                        } else if (event.key === "ArrowRight" && index < 5) {
                          inputs.current[index + 1]?.focus();
                        }
                      }}
                      onPaste={(event) => {
                        const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                        if (!digits) return;
                        event.preventDefault();
                        field.onChange(digits);
                        if (fieldState.error?.type === "server") clearErrors("code");
                        inputs.current[Math.min(digits.length, 5)]?.focus();
                      }}
                      className={`h-12 min-w-0 rounded-xl border bg-background text-center text-lg font-semibold tabular-nums outline-none transition focus-visible:ring-2 focus-visible:ring-ring ${
                        fieldState.error
                          ? "border-destructive ring-1 ring-destructive/30"
                          : "border-input"
                      }`}
                    />
                  ))}
                </div>
                {fieldState.error && (
                  <p id="authOtpCode-error" className="mt-2 text-xs font-medium text-destructive" role="alert">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />
        </div>
        <Button className="w-full" size="lg" type="submit" disabled={isSubmitting || resending}>
          {isSubmitting ? <LoaderCircle className="animate-spin" size={17} /> : null}
          {isSubmitting ? "Verifying…" : "Verify and continue"}
          {!isSubmitting ? <ArrowRight size={17} /> : null}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Button type="button" variant="ghost" size="sm" onClick={onResend} disabled={resending || resendWaitSeconds > 0}>
          {resending ? <LoaderCircle className="animate-spin" size={15} /> : null}
          {resending ? "Sending code…" : resendWaitSeconds > 0 ? `Resend in ${resendWaitSeconds}s` : "Resend code"}
        </Button>
        <button type="button" className="font-medium text-primary hover:underline disabled:opacity-60" disabled={resending || isSubmitting} onClick={onStartOver}>
          {mode === "signup" ? "Change account details" : mode === "change" ? "Edit password details" : mode === "login" ? "Use a different account" : "Start over"}
        </button>
      </div>
    </div>
  );
}

export function LoginForm() {
  const otp = useAuthOtpChallenge("login");
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const finishSignIn = async (accessToken: string) => {
    otp.clear();
    setAccessToken(accessToken);
    await queryClient.invalidateQueries();
    toast.success("Welcome back.");
  };

  const onSubmit = async (input: LoginFormValues) => {
    try {
      const { session, challenge } = await authService.login(input);
      if (session) await finishSignIn(session.accessToken);
      else if (challenge) otp.begin({ challengeId: challenge.challengeId, email: input.email }, challenge.emailDeliveryStatus);
      else throw new Error("Could not start sign-in. Try again.");
    } catch (error) {
      showErrorToast(error);
    }
  };

  const verify = async (code: string) => {
    if (!otp.challenge) return;
    const { accessToken } = await authService.verifyAuthOtp(otp.challenge.challengeId, code);
    await finishSignIn(accessToken);
  };

  if (otp.showOtpStep && otp.challenge) {
    return (
      <AuthOtpStep
        mode="login"
        challenge={otp.challenge}
        resending={otp.resending}
        resendWaitSeconds={otp.resendWaitSeconds}
        onResend={otp.resend}
        onStartOver={otp.clear}
        onVerify={verify}
      />
    );
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Sign in"
        title="Welcome back"
        description="Sign in to your workspace. If your email still needs verification, we’ll send you a one-time code."
      />
      <OAuthButtons />
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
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
      <p className="mt-4 text-center text-sm text-muted-foreground">
        New to Zep Docx?{" "}
        <Link href="/signup" className="font-semibold text-primary hover:underline">Create an account</Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const otp = useAuthOtpChallenge("signup");
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (input: SignupFormValues) => {
    try {
      const challenge = await authService.register(input);
      otp.begin({ challengeId: challenge.challengeId, email: input.email }, challenge.emailDeliveryStatus);
    } catch (error) {
      showErrorToast(error);
    }
  };

  const verify = async (code: string) => {
    if (!otp.challenge) return;
    const payload = await authService.verifyAuthOtp(otp.challenge.challengeId, code);
    otp.clear();
    setAccessToken(payload.accessToken);
    await queryClient.invalidateQueries();
    toast.success("Email verified. Your account is ready.");
    router.replace("/dashboard");
  };

  if (otp.showOtpStep && otp.challenge) {
    return (
      <AuthOtpStep
        mode="signup"
        challenge={otp.challenge}
        resending={otp.resending}
        resendWaitSeconds={otp.resendWaitSeconds}
        onResend={otp.resend}
        onStartOver={otp.clear}
        onVerify={verify}
      />
    );
  }

  return (
    <div>
      <AuthHeading
        eyebrow="Get started"
        title="Create your account"
        description="Create your account, then confirm your email with a one-time code."
      />
      <OAuthButtons />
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
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}

export function useAccountCode(request: (email: string) => Promise<string>) {
  const [challenge, setChallenge] = useState<PendingAuthOtp | null>(null);
  const [pending, setPending] = useState(false);
  const [availableAt, setAvailableAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState("");
  const [lastRequestedEmail, setLastRequestedEmail] = useState("");
  useEffect(() => {
    if (!availableAt) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((availableAt - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [availableAt]);

  const send = async (email: string) => {
    if (pending) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (remaining > 0 && lastRequestedEmail === normalizedEmail) {
      setError(`Wait ${remaining} seconds before requesting another code.`);
      return;
    }
    setPending(true);
    setError("");
    try {
      const challengeId = await request(normalizedEmail);
      setChallenge({ email: normalizedEmail, challengeId });
      setLastRequestedEmail(normalizedEmail);
      setAvailableAt(Date.now() + 60_000);
      setRemaining(60);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return { challenge, pending, remaining, send, error, clear: () => { setError(""); setChallenge(null); } };
}

export function ForgotPasswordForm({ accountEmail }: { accountEmail?: string }) {
  const flow = useAccountCode(authService.requestPasswordResetCode);
  const challenge = flow.challenge;
  const [token, setToken] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);
  const headingLevel = accountEmail ? "h2" : "h1";
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: accountEmail ?? "" },
  });

  return <div>
    <AuthSteps labels={["Email address", "Email code", "New password"]} current={complete ? 3 : token ? 2 : challenge ? 1 : 0} />
    <div key={complete ? "complete" : token ? "password" : challenge ? "code" : "email"} className="surface-enter">
      {complete ? <PasswordUpdated headingLevel={headingLevel} /> : token ? <PasswordResetFields token={token} headingLevel={headingLevel} onComplete={() => { setToken(null); flow.clear(); setComplete(true); }} /> : challenge ? (
        <AuthOtpStep key={challenge.challengeId} mode="recovery" inWorkspace={Boolean(accountEmail)} challenge={challenge}
          resending={flow.pending} resendWaitSeconds={flow.remaining}
          onStartOver={flow.clear} onResend={() => void flow.send(challenge.email)}
          onVerify={async (code) => {
            setToken(await authService.verifyPasswordResetCode(challenge.challengeId, code));
          }} />
      ) : <>
        <AuthHeading level={headingLevel} eyebrow="Step 1 of 3" title="Reset your password" description={accountEmail ? "Request a six-digit code for the email on your account." : "Enter your account email to request a six-digit reset code."} />
        <form className="space-y-5" onSubmit={handleSubmit(({ email }) => flow.send(email))} noValidate>
          <FormField id="recoveryEmail" label="Email address" type="email" autoComplete="email" placeholder="you@company.com" readOnly={Boolean(accountEmail)} error={errors.email?.message} {...register("email")} />
          <SubmitButton pending={isSubmitting}>Request reset code</SubmitButton>
        </form>
      </>}
    </div>
    {flow.error && <p role="alert" className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">{flow.error}</p>}
    {token && <Button className="mt-3" variant="ghost" type="button" onClick={() => { setToken(null); flow.clear(); }}>Request a new code</Button>}
    {!complete && <Link href={accountEmail ? "/settings/security" : "/login"} className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft size={15} />{accountEmail ? "Back to Password settings" : "Back to sign in"}
    </Link>}
  </div>;
}

export function PasswordUpdated({ headingLevel }: { headingLevel: "h1" | "h2" }) {
  return <div role="status">
    <span className="mb-4 grid size-11 place-items-center rounded-xl bg-success/10 text-success"><CheckCircle2 size={23} aria-hidden="true" /></span>
    <AuthHeading level={headingLevel} eyebrow="Password security" title="Password updated" description="Sign in again with your new password. Your previous sessions have ended." />
    <Button size="lg" className="w-full" onClick={() => window.location.replace("/login")}>Sign in <ArrowRight size={17} aria-hidden="true" /></Button>
  </div>;
}

export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  return <PasswordResetFields token={token} />;
}

function PasswordResetFields({ token, onComplete, headingLevel }: { token: string | null; onComplete?: () => void; headingLevel?: "h1" | "h2" }) {
  const router = useRouter();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ newPassword }: ResetPasswordFormValues) => {
    if (!token) return;
    try {
      await authService.resetPassword(token, newPassword);
      if (onComplete) {
        onComplete();
        return;
      }
      toast.success("Password updated. Sign in with your new password.");
      router.replace("/login");
    } catch (error) {
      showErrorToast(error);
    }
  };

  return (
    <div>
      <AuthHeading
        level={headingLevel}
        eyebrow={onComplete ? "Step 3 of 3" : "Password recovery"}
        title="Choose a new password"
        description={onComplete ? "Email code verified. Choose a new password between 15 and 128 characters." : "The reset link can be used once."}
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
      {!onComplete && <Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={15} /> Back to sign in
      </Link>}
    </div>
  );
}

export function VerifyEmailForm() {
  const token = useSearchParams().get("token");
  return token ? <LegacyVerifyEmailForm token={token} /> : <AccountEmailVerification />;
}

function AccountEmailVerification() {
  const status = useAuthStore((state) => state.status);
  const userQuery = useCurrentUser();
  const queryClient = useQueryClient();
  const flow = useAccountCode(authService.requestEmailVerificationCode);
  const [verified, setVerified] = useState(false);
  const user = userQuery.data;
  if (status === "initializing" || (status === "authenticated" && userQuery.isPending)) {
    return <p role="status" className="text-sm text-muted-foreground">Checking your account…</p>;
  }
  if (status !== "authenticated") {
    return <div>
      <AuthHeading eyebrow="Email verification" title="Sign in to verify your email" description="Open email verification from your account to request a new code." />
      <Button asChild><Link href="/login">Sign in</Link></Button>
    </div>;
  }
  if (!user) {
    return <div><p role="alert" className="text-sm text-destructive">Could not load your account.</p>
      <Button className="mt-3" variant="outline" onClick={() => void userQuery.refetch()}>Try again</Button>
    </div>;
  }
  if (verified || user.emailVerifiedAt) {
    return <div>
      <AuthHeading eyebrow="Email verification" title="Your email is verified" description="You can continue to your account settings." />
      <Button asChild><Link href="/settings/profile">Back to profile</Link></Button>
    </div>;
  }
  const challenge = flow.challenge;
  return <div>
    <AuthSteps labels={["Request code", "Verify email"]} current={challenge ? 1 : 0} />
    {challenge ? <AuthOtpStep key={challenge.challengeId} mode="email" challenge={challenge}
      resending={flow.pending} resendWaitSeconds={flow.remaining} onStartOver={flow.clear}
      onResend={() => void flow.send(user.email)} onVerify={async (code) => {
        await authService.verifyEmailCode(challenge.challengeId, code);
        setVerified(true);
        await queryClient.invalidateQueries({ queryKey: userQueryKeys.profile });
      }} /> : <>
      <AuthHeading eyebrow="Step 1 of 2" title="Verify your email" description={"Request a six-digit verification code for " + maskEmail(user.email) + "."} />
      <Button onClick={() => void flow.send(user.email)} disabled={flow.pending}>{flow.pending ? "Requesting…" : "Request verification code"}</Button>
    </>}
    {flow.error && <p role="alert" className="mt-4 text-sm text-destructive">{flow.error}</p>}
  </div>;
}

function LegacyVerifyEmailForm({ token }: { token: string }) {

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
