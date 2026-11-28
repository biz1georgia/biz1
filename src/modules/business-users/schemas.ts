import { z } from "zod";
import { TENANT_USER_ROLES } from "./roles";

export const businessUserSignInSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
});

export type BusinessUserSignInInput = z.infer<
  typeof businessUserSignInSchema
>;

export const businessUserSignUpSchema = z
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

export type BusinessUserSignUpInput = z.infer<
  typeof businessUserSignUpSchema
>;

export const inviteMemberSchema = z.object({
  businessId: z.string().trim().min(1).max(64),
  email: z.email(),
  tenantUserRole: z.enum(TENANT_USER_ROLES),
});

export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;