export {
  auth,
  getAuth,
  isGoogleOAuthConfigured,
  type AuthInstance,
  type AuthSession,
  type AuthUser,
} from "./auth";
export {
  requireAuth,
  requireBusinessPermission,
  requirePlatformPermission,
  requireTenantPermission,
} from "./guards";
export {
  getHostSession as getCurrentSession,
} from "@/modules/access/session";
export {
  createWorkspaceSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  updateProfileSchema,
  type CreateWorkspaceInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
  type UpdateProfileInput,
} from "./schemas";
