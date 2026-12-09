import { z } from "zod";

export const MIN_NEW_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
export const NEW_PASSWORD_HINT = `Use ${MIN_NEW_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} characters. Choose a unique password or a longer passphrase.`;

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.");

const newPasswordSchema = z.string().superRefine(async (password, ctx) => {
  const length = Array.from(password).length;
  if (length < MIN_NEW_PASSWORD_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Use at least ${MIN_NEW_PASSWORD_LENGTH} characters.`,
    });
    return;
  }
  if (length > MAX_PASSWORD_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`,
    });
    return;
  }
  const { passesPasswordStrengthCheck } = await import("./password-strength");
  if (!passesPasswordStrengthCheck(password)) {
    ctx.addIssue({ code: "custom", message: "Choose a stronger password, such as a longer, unique passphrase." });
  }
});

const existingPasswordSchema = (required: string) => z.string().min(1, required).superRefine((password, ctx) => {
  if (Array.from(password).length > MAX_PASSWORD_LENGTH) {
    ctx.addIssue({ code: "custom", message: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.` });
  }
});

export const loginSchema = z.object({
  email: emailSchema,
  password: existingPasswordSchema("Enter your password."),
});

export const authOtpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code sent to your email."),
});

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(50),
  lastName: z.string().trim().max(50).optional().or(z.literal("")),
  email: emailSchema,
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, "Confirm your password."),
}).refine((value) => value.password === value.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, "Confirm your password."),
}).refine((value) => value.newPassword === value.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100),
  lastName: z.string().trim().max(100),
  avatarUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https$/ }).max(2048, "Avatar URL is too long."),
  ]),
});

export const changePasswordSchema = z.object({
  currentPassword: existingPasswordSchema("Enter your current password."),
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, "Confirm your new password."),
}).refine((value) => value.newPassword === value.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type AuthOtpFormValues = z.infer<typeof authOtpSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
