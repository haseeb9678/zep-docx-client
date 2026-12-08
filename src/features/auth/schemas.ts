import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.");

const passwordSchema = z.string().superRefine((password, ctx) => {
  const length = Array.from(password).length;
  if (length < 15) {
    ctx.addIssue({
      code: "custom",
      message: "Use at least 15 characters.",
    });
  }
  if (length > 128) {
    ctx.addIssue({
      code: "custom",
      message: "Password cannot exceed 128 characters.",
    });
  }
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const authOtpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code sent to your email."),
});

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(50),
  lastName: z.string().trim().max(50).optional().or(z.literal("")),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "Confirm your password."),
}).refine((value) => value.password === value.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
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
  currentPassword: z.string().min(1, "Enter your current password.").max(128),
  newPassword: passwordSchema,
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
