import { z } from "zod";
import { SELECTABLE_USER_TYPES } from "./roles";

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.email(),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "passwords_mismatch",
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "passwords_mismatch",
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const completeOnboardingSchema = z.object({
  userType: z.enum(SELECTABLE_USER_TYPES),
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
